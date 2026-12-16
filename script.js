import { auth, db } from "./firebase.js";

import {
    createUserWithEmailAndPassword,
    onAuthStateChanged,
    signInWithEmailAndPassword,
    signOut
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";

import {
    addDoc,
    collection,
    doc,
    getDoc,
    onSnapshot,
    serverTimestamp,
    setDoc,
    deleteDoc
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

const form = document.getElementById("lostForm");
const lostList = document.getElementById("lostList");
const authForm = document.getElementById("authForm");
const authMessage = document.getElementById("authMessage");
const authSection = document.getElementById("authSection");
const userSection = document.getElementById("userSection");
const userStatus = document.getElementById("userStatus");
const appContent = document.getElementById("appContent");
const signUpButton = document.getElementById("signUpButton");
const signOutButton = document.getElementById("signOutButton");
const registerPage = document.getElementById("registerPage");
const listPage = document.getElementById("listPage");
const detailPage = document.getElementById("detailPage");
const detailContent = document.getElementById("detailContent");
const showListBtn = document.getElementById("showListBtn");
const backToRegisterBtn = document.getElementById("backToRegisterBtn");
const backToListFromDetailBtn = document.getElementById("backToListFromDetailBtn");
const searchInput = document.getElementById("searchInput");

let currentRole = null;
let stopWatchingItems = null;
let isSigningUp = false;
let allItems = [];

function showAuthError(error) {
    console.error("認証エラー：", error);
    const message = "認証に失敗しました。入力内容をご確認ください。";
    if (auth.currentUser) {
        userStatus.textContent = message;
    } else {
        authMessage.textContent = message;
    }
}

function showPage(page) {
    if ((page === listPage || page === detailPage) && currentRole !== "staff") {
        return;
    }

    registerPage.hidden = true;
    listPage.hidden = true;
    detailPage.hidden = true;
    page.hidden = false;
}

function renderItems() {
    lostList.innerHTML = "";

    const keyword = searchInput.value.trim().toLowerCase();
    const filteredItems = allItems.filter(function(item) {
        const searchText = [
            item.name,
            item.category,
            item.place,
            item.note
        ].join(" ").toLowerCase();

        return searchText.includes(keyword);
    });

    if (filteredItems.length === 0) {
        lostList.textContent = "該当する物品がありません。";
        return;
    }

    filteredItems.forEach(function(item) {
        const div = document.createElement("div");
        div.className = "item";

        const title = document.createElement("h3");
        title.textContent = item.name;

        const place = document.createElement("p");
        place.textContent = "拾った場所：" + item.place;

        // 物品情報をまとめる
        const info = document.createElement("div");
        info.className = "item-info";

        info.appendChild(title);
        info.appendChild(place);

        div.appendChild(info);

        // 職員のみ削除ボタンを表示
        if (currentRole === "staff") {
            const deleteButton = document.createElement("button");
            deleteButton.textContent = "削除";
            deleteButton.className = "delete-button";

            deleteButton.addEventListener("click", function(event) {
                event.stopPropagation();
                deleteItem(item.id);
            });

            div.appendChild(deleteButton);
        }

        div.addEventListener("click", function() {
            showDetailPage(item.id);
        });

        lostList.appendChild(div);
    });
}

// 落とし物を削除する
async function deleteItem(itemId) {
    if (currentRole !== "staff" || !auth.currentUser) {
        alert("削除する権限がありません。");
        return;
    }

    const confirmDelete = confirm(
        "この物品を削除してもよろしいですか？"
    );

    if (!confirmDelete) {
        return;
    }

    try {
        await deleteDoc(doc(db, "lost_items", itemId));
        alert("削除が完了しました。");
    } catch (error) {
        console.error("削除エラー：", error);
        alert("削除に失敗しました。");
    }
}

function showItems() {
    if (currentRole !== "staff" || !auth.currentUser) {
        return;
    }

    if (stopWatchingItems) {
        stopWatchingItems();
    }

    const ownerUid = auth.currentUser.uid;
    const itemsRef = collection(db, "lost_items");
    stopWatchingItems = onSnapshot(itemsRef, function(snapshot) {
        if (auth.currentUser?.uid !== ownerUid || currentRole !== "staff") {
            return;
        }

        allItems = snapshot.docs.map(function(itemDoc) {
            return { id: itemDoc.id, ...itemDoc.data() };
        });
        renderItems();
    }, function(error) {
        if (auth.currentUser?.uid !== ownerUid || currentRole !== "staff") {
            return;
        }
        console.error("データ取得エラー：", error);
        lostList.textContent = "落とし物一覧を取得できませんでした。";
        userStatus.textContent = "落とし物一覧を取得できませんでした。";
    });
}

async function showDetailPage(itemId) {
    if (currentRole !== "staff" || !auth.currentUser) {
        return;
    }

    const ownerUid = auth.currentUser.uid;
    try {
        const itemSnap = await getDoc(doc(db, "lost_items", itemId));
        if (auth.currentUser?.uid !== ownerUid || currentRole !== "staff") {
            return;
        }

        if (!itemSnap.exists()) {
            alert("物品が見つかりませんでした。");
            return;
        }

        const item = itemSnap.data();
        detailContent.innerHTML = "";

        const title = document.createElement("h2");
        title.textContent = item.name;
        detailContent.appendChild(title);

        [
            "カテゴリ：" + item.category,
            "拾った場所：" + item.place,
            "拾った日付：" + item.date,
            "特徴・備考：" + item.note
        ].forEach(function(detail) {
            const paragraph = document.createElement("p");
            paragraph.textContent = detail;
            detailContent.appendChild(paragraph);
        });

        showPage(detailPage);
    } catch (error) {
        if (auth.currentUser?.uid !== ownerUid) {
            return;
        }
        console.error("詳細取得エラー：", error);
        alert("詳細情報の取得に失敗しました。");
    }
}

async function showAuthenticatedUser(user) {
    appContent.hidden = true;
    currentRole = null;

    try {
        const profile = await getDoc(doc(db, "users", user.uid));
        if (auth.currentUser?.uid !== user.uid) {
            return;
        }

        if (!profile.exists()) {
            userStatus.textContent = "ユーザープロフィールが存在しません。管理者にお問い合わせください。";
            return;
        }

        const role = profile.data().role;
        if (role !== "student" && role !== "staff") {
            userStatus.textContent = "ユーザープロフィールのroleが不正です。管理者にお問い合わせください。";
            return;
        }

        currentRole = role;
        userStatus.textContent = `ログイン中：${user.email}（${role === "staff" ? "事務職員" : "学生"}）`;
        showListBtn.hidden = role !== "staff";
        appContent.hidden = false;
        showPage(registerPage);

        if (role === "staff") {
            showItems();
        }
    } catch (error) {
        if (auth.currentUser?.uid !== user.uid) {
            return;
        }
        console.error("ユーザー情報取得エラー：", error);
        userStatus.textContent = "ユーザー情報を取得できませんでした。通信状況とプロフィール設定をご確認ください。";
    }
}

authForm.addEventListener("submit", async function(event) {
    event.preventDefault();
    authMessage.textContent = "";

    try {
        await signInWithEmailAndPassword(
            auth,
            document.getElementById("email").value,
            document.getElementById("password").value
        );
    } catch (error) {
        showAuthError(error);
    }
});

signUpButton.addEventListener("click", async function() {
    if (isSigningUp || !authForm.reportValidity()) {
        return;
    }

    authMessage.textContent = "";
    isSigningUp = true;
    signUpButton.disabled = true;

    try {
        const credentials = await createUserWithEmailAndPassword(
            auth,
            document.getElementById("email").value,
            document.getElementById("password").value
        );
        await setDoc(doc(db, "users", credentials.user.uid), { role: "student" });
    } catch (error) {
        showAuthError(error);
    } finally {
        isSigningUp = false;
        signUpButton.disabled = false;
        if (auth.currentUser) {
            await showAuthenticatedUser(auth.currentUser);
        }
    }
});

signOutButton.addEventListener("click", async function() {
    try {
        await signOut(auth);
        authMessage.textContent = "";
    } catch (error) {
        showAuthError(error);
    }
});

showListBtn.addEventListener("click", function() {
    showPage(listPage);
});

backToRegisterBtn.addEventListener("click", function() {
    showPage(registerPage);
});

backToListFromDetailBtn.addEventListener("click", function() {
    showPage(listPage);
});

searchInput.addEventListener("input", renderItems);

form.addEventListener("submit", async function(event) {
    event.preventDefault();
    if (!auth.currentUser || (currentRole !== "student" && currentRole !== "staff")) {
        alert("ログインとプロフィール確認が必要です。");
        return;
    }

    const item = {
        name: document.getElementById("name").value,
        category: document.getElementById("category").value,
        place: document.getElementById("place").value,
        date: document.getElementById("date").value,
        note: document.getElementById("note").value,
        createdAt: serverTimestamp()
    };

    try {
        const itemRef = await addDoc(collection(db, "lost_items"), item);
        form.reset();
        alert("登録が完了しました！");

        if (currentRole === "staff") {
            await showDetailPage(itemRef.id);
        }
    } catch (error) {
        console.error("登録エラー：", error);
        alert("登録に失敗しました。");
    }
});

onAuthStateChanged(auth, async function(user) {
    authMessage.textContent = "";
    authSection.hidden = Boolean(user);
    userSection.hidden = !user;
    appContent.hidden = true;
    showListBtn.hidden = true;
    currentRole = null;

    if (stopWatchingItems) {
        stopWatchingItems();
        stopWatchingItems = null;
    }
    allItems = [];
    lostList.innerHTML = "";
    searchInput.value = "";
    registerPage.hidden = true;
    listPage.hidden = true;
    detailPage.hidden = true;
    detailContent.innerHTML = "";

    if (!user) {
        userStatus.textContent = "";
        return;
    }

    if (isSigningUp) {
        userStatus.textContent = "学生プロフィールを設定しています。";
        return;
    }

    await showAuthenticatedUser(user);
});
