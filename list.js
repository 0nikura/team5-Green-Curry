const lostList = document.getElementById("lostList");
const count = document.getElementById("count");

const items = JSON.parse(localStorage.getItem("lostItems")) || [];

count.textContent = "登録件数：" + items.length + "件";

if (items.length === 0) {
    lostList.textContent = "登録された落とし物はありません。";
}

items.forEach(function(item) {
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