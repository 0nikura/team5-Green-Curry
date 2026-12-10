
import { auth, db } from "./firebase.js";

import {
    createUserWithEmailAndPassword,
    onAuthStateChanged,
    signInWithEmailAndPassword,
    signOut
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";

import {
    collection,
    addDoc,
    doc,
    getDoc,
    onSnapshot,
    setDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

const form = document.getElementById("lostForm");
const lostList = document.getElementById("lostList");
const authForm = document.getElementById("authForm");
const authMessage = document.getElementById("authMessage");
const authSection = document.getElementById("authSection");
const userSection = document.getElementById("userSection");
const userStatus = document.getElementById("userStatus");
const appContent = document.getElementById("appContent");
const lostListSection = document.getElementById("lostListSection");
const signUpButton = document.getElementById("signUpButton");
const signOutButton = document.getElementById("signOutButton");
let stopWatchingItems = null;
let isSigningUp = false;

function showAuthError(error) {
    console.error("認証エラー：", error);
    const message = "認証に失敗しました。入力内容をご確認ください。";
    if (auth.currentUser) {
        userStatus.textContent = message;
    } else {
        authMessage.textContent = message;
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

// Firestoreのデータをリアルタイムで取得
function showItems() {
    if (stopWatchingItems) {
        stopWatchingItems();
    }

    const itemsRef = collection(db, "lost_items");

    stopWatchingItems = onSnapshot(itemsRef, function(snapshot) {
        lostList.innerHTML = "";

        snapshot.forEach(function(doc) {
            const item = doc.data();

            const div = document.createElement("div");
            div.className = "item";

            const title = document.createElement("h3");
            title.textContent = item.name;
            div.appendChild(title);

            const details = [
                "カテゴリ：" + item.category,
                "拾った場所：" + item.place,
                "拾った日付：" + item.date,
                "特徴・備考：" + item.note
            ];

            details.forEach(function(detail) {
                const p = document.createElement("p");
                p.textContent = detail;
                div.appendChild(p);
            });

            lostList.appendChild(div);
        });
    }, function(error) {
        console.error("データ取得エラー：", error);
        lostList.innerHTML = "";
        userStatus.textContent = "落とし物一覧を取得できませんでした。";
    });
}

async function showAuthenticatedUser(user) {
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

        userStatus.textContent = `ログイン中：${user.email}（${role === "staff" ? "事務職員" : "学生"}）`;
        appContent.hidden = false;
        lostListSection.hidden = role !== "staff";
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

onAuthStateChanged(auth, async function(user) {
    authMessage.textContent = "";
    authSection.hidden = Boolean(user);
    userSection.hidden = !user;
    appContent.hidden = true;
    lostListSection.hidden = true;
    if (stopWatchingItems) {
        stopWatchingItems();
        stopWatchingItems = null;
    }
    lostList.innerHTML = "";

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

// 遺失物を登録
form.addEventListener("submit", async function(event) {
    event.preventDefault();

    const item = {
        name: document.getElementById("name").value,
        category: document.getElementById("category").value,
        place: document.getElementById("place").value,
        date: document.getElementById("date").value,
        note: document.getElementById("note").value,
        createdAt: serverTimestamp()
    };

    try {
        await addDoc(collection(db, "lost_items"), item);

        form.reset();

        alert("登録しました！");
    } catch (error) {
        console.error("登録エラー：", error);
        alert("登録に失敗しました。");
    }
});