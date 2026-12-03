
import { db } from "./firebase.js";

import {
    collection,
    addDoc,
    onSnapshot,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

const form = document.getElementById("lostForm");
const lostList = document.getElementById("lostList");

// Firestoreのデータをリアルタイムで取得
function showItems() {
    const itemsRef = collection(db, "lost_items");

    onSnapshot(itemsRef, function(snapshot) {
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
    });
}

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

showItems();