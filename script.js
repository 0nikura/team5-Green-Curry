
import { db } from "./firebase.js";

import {
    collection,
    addDoc,
    onSnapshot,
    doc,
    getDoc,
    serverTimestamp,
    deleteDoc
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

// HTMLの要素を取得
const form = document.getElementById("lostForm");
const lostList = document.getElementById("lostList");

const registerPage = document.getElementById("registerPage");
const listPage = document.getElementById("listPage");
const detailPage = document.getElementById("detailPage");

const detailContent = document.getElementById("detailContent");

// ボタン
const showListBtn = document.getElementById("showListBtn");
const backToRegisterBtn = document.getElementById("backToRegisterBtn");
const backToListFromDetailBtn =
    document.getElementById("backToListFromDetailBtn");

// 現在の画面を切り替える
function showPage(page) {
    registerPage.hidden = true;
    listPage.hidden = true;
    detailPage.hidden = true;

    page.hidden = false;
}

// 登録画面へ戻る
showListBtn.addEventListener("click", function() {
    showPage(listPage);
});

// 一覧画面から登録画面へ戻る
backToRegisterBtn.addEventListener("click", function() {
    showPage(registerPage);
});

// 詳細画面から一覧画面へ戻る
backToListFromDetailBtn.addEventListener("click", function() {
    showPage(listPage);
});

// 物品一覧を表示する

function showItems() {
    const itemsRef = collection(db, "lost_items");
    const searchInput = document.getElementById("searchInput");

    let allItems = [];

    // 搜尋及顯示物品
    function renderItems() {
        lostList.innerHTML = "";

        const keyword = searchInput.value.trim().toLowerCase();

        const filteredItems = allItems.filter(function(itemData) {
            const searchText = [
                itemData.name,
                itemData.category,
                itemData.place,
                itemData.note
            ].join(" ").toLowerCase();

            return searchText.includes(keyword);
        });

        if (filteredItems.length === 0) {
            lostList.textContent = "該当する物品がありません。";
            return;
        }


        filteredItems.forEach(function(itemData) {
            const div = document.createElement("div");
            div.className = "item";

            const title = document.createElement("h3");
            title.textContent = itemData.name;

            const place = document.createElement("p");
            place.textContent = "拾った場所：" + itemData.place;

            // 削除ボタン
            const deleteButton = document.createElement("button");
            deleteButton.textContent = "削除";
            deleteButton.className = "delete-button";

            deleteButton.addEventListener("click", function(event) {
                event.stopPropagation();
                deleteItem(itemData.id);
            });

            const info = document.createElement("div");
            info.className = "item-info";

            info.appendChild(title);
            info.appendChild(place);

            div.appendChild(info);
            div.appendChild(deleteButton);

            div.addEventListener("click", function() {
                showDetailPage(itemData.id);
            });

            div.style.cursor = "pointer";

            lostList.appendChild(div);
        });

    }

    // 輸入文字時即時搜尋
    searchInput.addEventListener("input", renderItems);

    // Firebase 即時取得資料
    onSnapshot(itemsRef, function(snapshot) {
        allItems = [];

        snapshot.forEach(function(itemDoc) {
            allItems.push({
                id: itemDoc.id,
                ...itemDoc.data()
            });
        });

        renderItems();

    }, function(error) {
        console.error("データ取得エラー：", error);
    });
}

// 物品を削除する
async function deleteItem(itemId) {
    const confirmDelete = confirm("この物品を削除してもよろしいですか？");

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

// 物品詳細画面を表示する
async function showDetailPage(itemId) {
    try {
        const itemRef = doc(db, "lost_items", itemId);
        const itemSnap = await getDoc(itemRef);

        if (!itemSnap.exists()) {
            alert("物品が見つかりませんでした。");
            return;
        }

        const item = itemSnap.data();

        detailContent.innerHTML = "";

        const title = document.createElement("h2");
        title.textContent = item.name;

        const details = [
            "カテゴリ：" + item.category,
            "拾った場所：" + item.place,
            "拾った日付：" + item.date,
            "特徴・備考：" + item.note
        ];

        detailContent.appendChild(title);

        details.forEach(function(detail) {
            const p = document.createElement("p");
            p.textContent = detail;
            detailContent.appendChild(p);
        });

        showPage(detailPage);

    } catch (error) {
        console.error("詳細取得エラー：", error);
        alert("詳細情報の取得に失敗しました。");
    }
}

// 物品を登録する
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
        const docRef = await addDoc(
            collection(db, "lost_items"),
            item
        );

        form.reset();

        alert("登録が完了しました！");

        // 登録した物品の詳細画面へ移動
        await showDetailPage(docRef.id);

    } catch (error) {
        console.error("登録エラー：", error);
        alert("登録に失敗しました。");
    }
});

// 初期画面
showPage(registerPage);

// Firebaseのデータを取得
showItems();
