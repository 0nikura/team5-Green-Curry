const form = document.getElementById("lostForm");
const lostList = document.getElementById("lostList");

let items = JSON.parse(localStorage.getItem("lostItems")) || [];

function showItems() {
    lostList.innerHTML = "";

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
}

form.addEventListener("submit", function(event) {
    event.preventDefault();

    const item = {
        name: document.getElementById("name").value,
        category: document.getElementById("category").value,
        place: document.getElementById("place").value,
        date: document.getElementById("date").value,
        note: document.getElementById("note").value
    };

    items.push(item);

    localStorage.setItem("lostItems", JSON.stringify(items));

    showItems();

    form.reset();

    alert("登録しました！");
});

showItems();