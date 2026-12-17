import { auth, db } from "./firebase.js";
import { supabase } from "./supabase.js";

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
    orderBy,
    query,
    serverTimestamp,
    setDoc,
    deleteDoc,
    updateDoc,
    where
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
// 写真関連の要素
const imageFile = document.getElementById("imageFile");
const cameraFile = document.getElementById("cameraFile");
const imagePreviewArea = document.getElementById("imagePreviewArea");
const imagePreview = document.getElementById("imagePreview");
const removeImageButton = document.getElementById("removeImageButton");

const contactPage = document.getElementById("contactPage");
const contactForm = document.getElementById("contactForm");
const contactEmail = document.getElementById("contactEmail");
const contactType = document.getElementById("contactType");
const contactMessage = document.getElementById("contactMessage");
const contactCount = document.getElementById("contactCount");
const showContactBtn = document.getElementById("showContactBtn");
const backFromContactBtn = document.getElementById("backFromContactBtn");

const inquiryListPage = document.getElementById("inquiryListPage");
const inquiryList = document.getElementById("inquiryList");
const inquiryFilter = document.getElementById("inquiryFilter");
const showInquiryListBtn = document.getElementById("showInquiryListBtn");
const backFromInquiryListBtn = document.getElementById("backFromInquiryListBtn");

const filterCategory = document.getElementById("filterCategory");
const filterPlace = document.getElementById("filterPlace");
const filterDateFrom = document.getElementById("filterDateFrom");
const filterDateTo = document.getElementById("filterDateTo");
const filterUploaded = document.getElementById("filterUploaded");
const filterHasImage = document.getElementById("filterHasImage");
const sortOrder = document.getElementById("sortOrder");
const clearFilterBtn = document.getElementById("clearFilterBtn");
const resultCount = document.getElementById("resultCount");

const reservePage = document.getElementById("reservePage");
const reserveForm = document.getElementById("reserveForm");
const reserveItemName = document.getElementById("reserveItemName");
const reserveStudentName = document.getElementById("reserveStudentName");
const reserveDate = document.getElementById("reserveDate");
const reserveSlot = document.getElementById("reserveSlot");
const backFromReserveBtn = document.getElementById("backFromReserveBtn");
const myReservationsPage = document.getElementById("myReservationsPage");
const myReservationList = document.getElementById("myReservationList");
const showMyReservationsBtn = document.getElementById("showMyReservationsBtn");
const backFromMyReservationsBtn = document.getElementById("backFromMyReservationsBtn");
const reservationAdminPage = document.getElementById("reservationAdminPage");
const todayVisitors = document.getElementById("todayVisitors");
const reservationFilter = document.getElementById("reservationFilter");
const reservationList = document.getElementById("reservationList");
const showReservationAdminBtn = document.getElementById("showReservationAdminBtn");
const backFromReservationAdminBtn = document.getElementById("backFromReservationAdminBtn");

const sidebarNav = document.getElementById("sidebarNav");
const navRegisterBtn = document.getElementById("navRegisterBtn");
const navListBtn = document.getElementById("navListBtn");

// 選択された写真を保存
let selectedImageFile = null;
let previewUrl = null;

let currentRole = null;
let stopWatchingItems = null;
let isSigningUp = false;
let allItems = [];
let allInquiries = [];
let reserveTargetItem = null;
let allMyReservations = [];
let allReservations = [];
let stopWatchingMyReservations = null;
let stopWatchingReservations = null;
let stopWatchingInquiries = null;

// Supabase Storage に写真をアップロード
async function uploadImage(file) {

    if (!file) {
        return null;
    }

    // ファイル形式から拡張子を取得
    const extensions = {
        "image/jpeg": "jpg",
        "image/png": "png",
        "image/webp": "webp"
    };

    const extension = extensions[file.type];

    // 保存先のファイルパスを作成
    const filePath = `${crypto.randomUUID()}.${extension}`;

    // Supabase Storage にアップロード
    const { error } = await supabase
        .storage
        .from("lost-item-images")
        .upload(filePath, file, {
            contentType: file.type,
            upsert: false
        });

    if (error) {
        throw error;
    }

    // 公開URLを取得
    const { data } = supabase
        .storage
        .from("lost-item-images")
        .getPublicUrl(filePath);

    return {
        url: data.publicUrl,
        path: filePath
    };
}

// 写真を選択したときの処理
function handleImageSelection(file, input) {

    if (!file) {
        return;
    }

    // ファイル形式を確認
    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ];

    if (!allowedTypes.includes(file.type)) {
        alert("JPEG、PNG、WebP形式の画像を選択してください。");
        input.value = "";
        return;
    }

    // ファイルサイズを確認（5MB）
    if (file.size > 5 * 1024 * 1024) {
        alert("写真のサイズは5MB以下にしてください。");
        input.value = "";
        return;
    }

    // 前のプレビューURLを解放
    if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
    }

    selectedImageFile = file;
    previewUrl = URL.createObjectURL(file);

    imagePreview.src = previewUrl;
    imagePreviewArea.hidden = false;
}

// ファイルから写真を選択
imageFile.addEventListener("change", function() {
    cameraFile.value = "";
    handleImageSelection(imageFile.files[0], imageFile);
});

// カメラで写真を撮影
cameraFile.addEventListener("change", function() {
    imageFile.value = "";
    handleImageSelection(cameraFile.files[0], cameraFile);
});

removeImageButton.addEventListener("click", function () {
    imageFile.value = "";
    cameraFile.value = "";
    selectedImageFile = null;
    if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
        previewUrl = null;
    }
    imagePreview.src = "";
    imagePreviewArea.hidden = true;
});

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
    // 詳細画面とお問い合わせ画面は学生と職員が表示できる
    if (
        (page === detailPage || page === contactPage) &&
        currentRole !== "staff" &&
        currentRole !== "student"
    ) {
        return;
    }

    // 職員のみ
    if (
        (page === inquiryListPage || page === reservationAdminPage) &&
        currentRole !== "staff"
    ) {
        return;
    }

    // 学生のみ
    if (
        (page === reservePage || page === myReservationsPage) &&
        currentRole !== "student"
    ) {
        return;
    }

    [
        registerPage, listPage, detailPage, contactPage,
        inquiryListPage, reservePage, myReservationsPage, reservationAdminPage
    ].forEach(function(p) {
        p.hidden = true;
    });
    page.hidden = false;

    // サイドメニューの選択中表示（詳細・予約申請は「一覧」扱い）
    const activeId = { detailPage: "listPage", reservePage: "listPage" }[page.id] || page.id;
    document.querySelectorAll(".nav-button").forEach(function(button) {
        button.classList.toggle("active", button.dataset.page === activeId);
    });

    window.scrollTo({ top: 0 });
}

// 登録フォームのカテゴリを絞り込みと旧データの表示に使う
const legacyCategories = new Map();
document.querySelectorAll("#category option").forEach(function(option) {
    if (option.dataset.legacyCategory) {
        legacyCategories.set(option.dataset.legacyCategory, option.value);
    }
    const copy = document.createElement("option");
    copy.value = option.value;
    copy.textContent = option.textContent;
    filterCategory.appendChild(copy);
});

function getCategoryLabel(category) {
    return legacyCategories.get(category) ?? category;
}

function toLocalDateString(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

// 登録日時を YYYY-MM-DD にする（取得前は null）
function getUploadedDateString(item) {
    if (!item.createdAt || !item.createdAt.toDate) {
        return null;
    }
    return toLocalDateString(item.createdAt.toDate());
}

// 登録日の選択肢から「この日以降」の日付を求める
function getUploadedFromDate() {
    const days = { today: 0, week: 6, month: 29 }[filterUploaded.value];
    if (days === undefined) {
        return null;
    }
    const date = new Date();
    date.setDate(date.getDate() - days);
    return toLocalDateString(date);
}

function getCreatedTime(item) {
    // 登録直後は createdAt が null なので、最新として扱う
    return item.createdAt && item.createdAt.toMillis
        ? item.createdAt.toMillis()
        : Date.now();
}

function getFilteredItems() {
    const keyword = searchInput.value.trim().toLowerCase();
    const category = filterCategory.value;
    const place = filterPlace.value.trim().toLowerCase();
    const dateFrom = filterDateFrom.value;
    const dateTo = filterDateTo.value;
    const uploadedFrom = getUploadedFromDate();
    const hasImageOnly = filterHasImage.checked;

    const result = allItems.filter(function(item) {
        const categoryLabel = getCategoryLabel(item.category);
        const searchText = [
            item.name,
            item.category,
            categoryLabel,
            item.place,
            item.note
        ].join(" ").toLowerCase();

        if (!searchText.includes(keyword)) {
            return false;
        }
        if (category && categoryLabel !== category) {
            return false;
        }
        if (place && !(item.place || "").toLowerCase().includes(place)) {
            return false;
        }
        // item.date は "YYYY-MM-DD" なので文字列のまま比較できる
        if (dateFrom && (!item.date || item.date < dateFrom)) {
            return false;
        }
        if (dateTo && (!item.date || item.date > dateTo)) {
            return false;
        }
        if (uploadedFrom) {
            const uploaded = getUploadedDateString(item);
            if (!uploaded || uploaded < uploadedFrom) {
                return false;
            }
        }
        if (hasImageOnly && !item.imageUrl) {
            return false;
        }
        return true;
    });

    result.sort(function(a, b) {
        if (sortOrder.value === "found-desc") {
            return (b.date || "").localeCompare(a.date || "");
        }
        if (sortOrder.value === "created-asc") {
            return getCreatedTime(a) - getCreatedTime(b);
        }
        return getCreatedTime(b) - getCreatedTime(a);
    });

    return result;
}

function renderItems() {
    lostList.innerHTML = "";

    const filteredItems = getFilteredItems();
    resultCount.textContent = `${filteredItems.length}件 / 全${allItems.length}件`;

    if (filteredItems.length === 0) {
        lostList.textContent = "該当する物品がありません。";
        return;
    }

    filteredItems.forEach(function(item) {
        const div = document.createElement("div");
        div.className = "item";

        // 写真がある場合は一覧に表示
        if (item.imageUrl) {
            const img = document.createElement("img");
            img.src = item.imageUrl;
            img.alt = item.name;
            img.className = "item-thumbnail";

            div.appendChild(img);
        }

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

async function deleteItem(itemId) {
    if (currentRole !== "staff" || !auth.currentUser) {
        alert("削除する権限がありません。");
        return;
    }

    if (!confirm("この物品を削除してもよろしいですか？")) {
        return;
    }

    try {
        const itemRef = doc(db, "lost_items", itemId);
        const itemSnap = await getDoc(itemRef);

        if (!itemSnap.exists()) {
            alert("物品が見つかりませんでした。");
            return;
        }

        const item = itemSnap.data();

        if (item.imagePath) {
            const { error } = await supabase.storage
                .from("lost-item-images")
                .remove([item.imagePath]);

            if (error) {
                throw error;
            }
        }

        await deleteDoc(itemRef);

        alert("削除が完了しました。");

    } catch (error) {
        console.error("削除エラー：", error);
        alert("削除に失敗しました：" + error.message);
    }
}


function showItems() {
    if (
        (currentRole !== "staff" && currentRole !== "student") ||
        !auth.currentUser
    ) {
        return;
    }

    if (stopWatchingItems) {
        stopWatchingItems();
    }

    const ownerUid = auth.currentUser.uid;
    const itemsRef = collection(db, "lost_items");
    stopWatchingItems = onSnapshot(itemsRef, function(snapshot) {
        if (auth.currentUser?.uid !== ownerUid || currentRole !== "staff" && currentRole !== "student") {
            return;
        }

        allItems = snapshot.docs.map(function(itemDoc) {
            return { id: itemDoc.id, ...itemDoc.data() };
        });
        renderItems();
    }, function(error) {
        if (auth.currentUser?.uid !== ownerUid || currentRole !== "staff" && currentRole !== "student") {
            return;
        }
        console.error("データ取得エラー：", error);
        lostList.textContent = "落とし物一覧を取得できませんでした。";
        userStatus.textContent = "落とし物一覧を取得できませんでした。";
    });
}

function formatDateTime(timestamp) {
    // 送信直後は createdAt がまだ null のことがある
    if (!timestamp || !timestamp.toDate) {
        return "送信中...";
    }
    return timestamp.toDate().toLocaleString("ja-JP");
}

function renderInquiries() {
    inquiryList.innerHTML = "";

    const filter = inquiryFilter.value;
    const filtered = allInquiries.filter(function(inquiry) {
        return filter === "all" || inquiry.status === filter;
    });

    if (filtered.length === 0) {
        inquiryList.textContent = "該当するお問い合わせはありません。";
        return;
    }

    filtered.forEach(function(inquiry) {
        const card = document.createElement("div");
        card.className = "inquiry-item";

        const header = document.createElement("div");
        header.className = "inquiry-header";

        const badge = document.createElement("span");
        const isDone = inquiry.status === "done";
        badge.className = "status-badge " + (isDone ? "status-done" : "status-new");
        badge.textContent = isDone ? "対応済み" : "未対応";

        const type = document.createElement("strong");
        type.textContent = inquiry.type;

        header.appendChild(badge);
        header.appendChild(type);

        const meta = document.createElement("p");
        meta.className = "inquiry-meta";
        meta.textContent =
            formatDateTime(inquiry.createdAt) + " / " +
            inquiry.email + "（" +
            (inquiry.role === "staff" ? "事務職員" : "学生") + "）";

        const message = document.createElement("p");
        message.className = "inquiry-message";
        message.textContent = inquiry.message;

        const toggleButton = document.createElement("button");
        toggleButton.type = "button";
        toggleButton.className = "inquiry-toggle-button";
        toggleButton.textContent = isDone ? "未対応に戻す" : "対応済みにする";
        toggleButton.addEventListener("click", function() {
            updateInquiryStatus(inquiry.id, isDone ? "new" : "done", toggleButton);
        });

        card.appendChild(header);
        card.appendChild(meta);
        card.appendChild(message);
        card.appendChild(toggleButton);
        inquiryList.appendChild(card);
    });
}

async function updateInquiryStatus(inquiryId, status, button) {
    if (currentRole !== "staff" || !auth.currentUser) {
        alert("操作する権限がありません。");
        return;
    }

    button.disabled = true;
    try {
        await updateDoc(doc(db, "inquiries", inquiryId), { status: status });
    } catch (error) {
        console.error("ステータス更新エラー：", error);
        alert("更新に失敗しました。");
        button.disabled = false;
    }
}

function showInquiries() {
    if (currentRole !== "staff" || !auth.currentUser) {
        return;
    }

    if (stopWatchingInquiries) {
        stopWatchingInquiries();
    }

    const ownerUid = auth.currentUser.uid;
    const inquiriesQuery = query(
        collection(db, "inquiries"),
        orderBy("createdAt", "desc")
    );

    stopWatchingInquiries = onSnapshot(inquiriesQuery, function(snapshot) {
        if (auth.currentUser?.uid !== ownerUid || currentRole !== "staff") {
            return;
        }

        allInquiries = snapshot.docs.map(function(inquiryDoc) {
            return { id: inquiryDoc.id, ...inquiryDoc.data() };
        });
        renderInquiries();
    }, function(error) {
        if (auth.currentUser?.uid !== ownerUid || currentRole !== "staff") {
            return;
        }
        console.error("お問い合わせ取得エラー：", error);
        inquiryList.textContent = "お問い合わせ一覧を取得できませんでした。";
    });
}

async function showDetailPage(itemId) {
    if (
        (currentRole !== "staff" && currentRole !== "student") ||
        !auth.currentUser
    ) {
        return;
    }

    const ownerUid = auth.currentUser.uid;
    try {
        const itemSnap = await getDoc(doc(db, "lost_items", itemId));
        if (
            auth.currentUser?.uid !== ownerUid ||
            (currentRole !== "staff" && currentRole !== "student")
        ) {
            return;
        }

        if (!itemSnap.exists()) {
            alert("物品が見つかりませんでした。");
            return;
        }

        const item = itemSnap.data();
        detailContent.innerHTML = "";

        // 写真がある場合は詳細画面に表示
        if (item.imageUrl) {
            const img = document.createElement("img");
            img.src = item.imageUrl;
            img.alt = item.name;
            img.className = "detail-image";
            detailContent.appendChild(img);
        }

        const title = document.createElement("h2");
        title.textContent = item.name;
        detailContent.appendChild(title);

        [
            "カテゴリ：" + getCategoryLabel(item.category),
            "拾った場所：" + item.place,
            "拾った日付：" + item.date,
            "特徴・備考：" + item.note
        ].forEach(function(detail) {
            const paragraph = document.createElement("p");
            paragraph.textContent = detail;
            detailContent.appendChild(paragraph);
        });

        if (currentRole === "student") {
            const reserveButton = document.createElement("button");
            reserveButton.type = "button";
            reserveButton.textContent = "この落とし物の受け取りを予約する";
            reserveButton.addEventListener("click", function() {
                openReservePage(itemId, item.name);
            });
            detailContent.appendChild(reserveButton);
        }

        showPage(detailPage);
    } catch (error) {
        if (auth.currentUser?.uid !== ownerUid) {
            return;
        }
        console.error("詳細取得エラー：", error);
        alert("詳細情報の取得に失敗しました。");
    }
}

// 時間帯（firestore.rules の一覧と同じ文字列にすること）
const RESERVATION_SLOTS = [
    "10:00-11:00",
    "11:00-12:00",
    "13:00-14:00",
    "14:00-15:00",
    "15:00-16:00",
    "16:00-17:00"
];

const RESERVATION_STATUS = {
    pending: { label: "確認待ち", className: "status-new" },
    confirmed: { label: "予約確定", className: "status-done" },
    rejected: { label: "受付不可", className: "status-rejected" }
};

function createSlotSelect(selected) {
    const select = document.createElement("select");
    RESERVATION_SLOTS.forEach(function(slot) {
        const option = document.createElement("option");
        option.value = slot;
        option.textContent = slot;
        select.appendChild(option);
    });
    select.value = selected;
    return select;
}

// 予約フォームの時間帯の選択肢
RESERVATION_SLOTS.forEach(function(slot) {
    const option = document.createElement("option");
    option.value = slot;
    option.textContent = slot;
    reserveSlot.appendChild(option);
});

// ---------- 学生：予約申請 ----------

function openReservePage(itemId, itemName) {
    reserveTargetItem = { id: itemId, name: itemName };
    reserveItemName.textContent = itemName;
    reserveDate.min = toLocalDateString(new Date());
    reserveDate.value = "";
    showPage(reservePage);
}

reserveForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    if (!auth.currentUser || currentRole !== "student" || !reserveTargetItem) {
        alert("予約するには学生アカウントでのログインが必要です。");
        return;
    }

    const studentName = reserveStudentName.value.trim();
    if (!studentName) {
        alert("氏名を入力してください。");
        return;
    }

    if (reserveDate.value < toLocalDateString(new Date())) {
        alert("今日以降の日付を選択してください。");
        return;
    }

    const submitButton = reserveForm.querySelector('button[type="submit"]');
    submitButton.disabled = true;

    try {
        await addDoc(collection(db, "reservations"), {
            uid: auth.currentUser.uid,
            email: auth.currentUser.email,
            studentName: studentName,
            itemId: reserveTargetItem.id,
            itemName: reserveTargetItem.name,
            preferredDate: reserveDate.value,
            preferredSlot: reserveSlot.value,
            status: "pending",
            createdAt: serverTimestamp()
        });

        reserveForm.reset();
        reserveTargetItem = null;
        alert("予約を申請しました。事務職員の確認をお待ちください。");
        showPage(myReservationsPage);
    } catch (error) {
        console.error("予約申請エラー：", error);
        alert("予約の申請に失敗しました。");
    } finally {
        submitButton.disabled = false;
    }
});

// ---------- 学生：予約状況 ----------

function renderMyReservations() {
    myReservationList.innerHTML = "";

    if (allMyReservations.length === 0) {
        myReservationList.textContent = "予約はありません。";
        return;
    }

    const sorted = allMyReservations.slice().sort(function(a, b) {
        return getCreatedTime(b) - getCreatedTime(a);
    });

    sorted.forEach(function(reservation) {
        const statusInfo = RESERVATION_STATUS[reservation.status] || RESERVATION_STATUS.pending;

        const card = document.createElement("div");
        card.className = "inquiry-item";

        const header = document.createElement("div");
        header.className = "inquiry-header";

        const badge = document.createElement("span");
        badge.className = "status-badge " + statusInfo.className;
        badge.textContent = statusInfo.label;

        const title = document.createElement("strong");
        title.textContent = reservation.itemName;

        header.appendChild(badge);
        header.appendChild(title);
        card.appendChild(header);

        const requested = document.createElement("p");
        requested.className = "inquiry-meta";
        requested.textContent =
            "希望：" + reservation.preferredDate + " " + reservation.preferredSlot;
        card.appendChild(requested);

        if (reservation.status === "confirmed") {
            const confirmed = document.createElement("p");
            confirmed.className = "inquiry-message";
            confirmed.textContent =
                "受け取り可能日時：" + reservation.confirmedDate + " " + reservation.confirmedSlot;
            card.appendChild(confirmed);
        }

        myReservationList.appendChild(card);
    });
}

function showMyReservations() {
    if (currentRole !== "student" || !auth.currentUser) {
        return;
    }

    if (stopWatchingMyReservations) {
        stopWatchingMyReservations();
    }

    const ownerUid = auth.currentUser.uid;
    let isFirstSnapshot = true;
    const myQuery = query(
        collection(db, "reservations"),
        where("uid", "==", ownerUid)
    );

    stopWatchingMyReservations = onSnapshot(myQuery, function(snapshot) {
        if (auth.currentUser?.uid !== ownerUid || currentRole !== "student") {
            return;
        }

        // 職員が確定・受付不可にしたとき、開いている学生にお知らせする
        if (!isFirstSnapshot) {
            snapshot.docChanges().forEach(function(change) {
                if (change.type !== "modified") {
                    return;
                }
                const r = change.doc.data();
                if (r.status === "confirmed") {
                    alert(
                        "予約が確定しました。\n" + r.itemName + "\n" +
                        r.confirmedDate + " " + r.confirmedSlot
                    );
                } else if (r.status === "rejected") {
                    alert("「" + r.itemName + "」の予約は受付できませんでした。");
                }
            });
        }
        isFirstSnapshot = false;

        allMyReservations = snapshot.docs.map(function(reservationDoc) {
            return { id: reservationDoc.id, ...reservationDoc.data() };
        });
        renderMyReservations();
    }, function(error) {
        if (auth.currentUser?.uid !== ownerUid || currentRole !== "student") {
            return;
        }
        console.error("予約取得エラー：", error);
        myReservationList.textContent = "予約状況を取得できませんでした。";
    });
}

// ---------- 職員：予約管理 ----------

async function updateReservation(reservationId, data, button) {
    if (currentRole !== "staff" || !auth.currentUser) {
        alert("操作する権限がありません。");
        return;
    }

    button.disabled = true;
    try {
        await updateDoc(doc(db, "reservations", reservationId), data);
    } catch (error) {
        console.error("予約更新エラー：", error);
        alert("更新に失敗しました。");
        button.disabled = false;
    }
}

function renderTodayVisitors() {
    todayVisitors.innerHTML = "";

    const today = toLocalDateString(new Date());
    const visitors = allReservations
        .filter(function(r) {
            return r.status === "confirmed" && r.confirmedDate === today;
        })
        .sort(function(a, b) {
            return RESERVATION_SLOTS.indexOf(a.confirmedSlot) -
                   RESERVATION_SLOTS.indexOf(b.confirmedSlot);
        });

    if (visitors.length === 0) {
        todayVisitors.textContent = "本日の来訪予定はありません。";
        return;
    }

    visitors.forEach(function(r) {
        const row = document.createElement("div");
        row.className = "today-visitor";

        const slot = document.createElement("span");
        slot.className = "today-visitor-slot";
        slot.textContent = r.confirmedSlot;

        const name = document.createElement("strong");
        name.textContent = r.studentName;

        const item = document.createElement("span");
        item.textContent = "（" + r.itemName + "）";

        row.appendChild(slot);
        row.appendChild(name);
        row.appendChild(item);
        todayVisitors.appendChild(row);
    });
}

function renderReservationAdmin() {
    renderTodayVisitors();
    reservationList.innerHTML = "";

    const filter = reservationFilter.value;
    const filtered = allReservations
        .filter(function(r) {
            return filter === "all" || r.status === filter;
        })
        .sort(function(a, b) {
            return getCreatedTime(b) - getCreatedTime(a);
        });

    if (filtered.length === 0) {
        reservationList.textContent = "該当する予約はありません。";
        return;
    }

    filtered.forEach(function(reservation) {
        const statusInfo = RESERVATION_STATUS[reservation.status] || RESERVATION_STATUS.pending;

        const card = document.createElement("div");
        card.className = "inquiry-item";

        const header = document.createElement("div");
        header.className = "inquiry-header";

        const badge = document.createElement("span");
        badge.className = "status-badge " + statusInfo.className;
        badge.textContent = statusInfo.label;

        const name = document.createElement("strong");
        name.textContent = reservation.studentName;

        header.appendChild(badge);
        header.appendChild(name);
        card.appendChild(header);

        const meta = document.createElement("p");
        meta.className = "inquiry-meta";
        meta.textContent = reservation.email + " / 物品：" + reservation.itemName;
        card.appendChild(meta);

        const requested = document.createElement("p");
        requested.className = "inquiry-message";
        requested.textContent =
            "希望：" + reservation.preferredDate + " " + reservation.preferredSlot;
        card.appendChild(requested);

        const actions = document.createElement("div");
        actions.className = "inquiry-actions";

        if (reservation.status === "pending") {
            // 受け取り可能な日時を職員が指定する（初期値は学生の希望）
            const edit = document.createElement("div");
            edit.className = "reservation-edit";

            const dateInput = document.createElement("input");
            dateInput.type = "date";
            dateInput.min = toLocalDateString(new Date());
            dateInput.value = reservation.preferredDate;

            const slotSelect = createSlotSelect(reservation.preferredSlot);

            edit.appendChild(dateInput);
            edit.appendChild(slotSelect);
            card.appendChild(edit);

            const confirmButton = document.createElement("button");
            confirmButton.type = "button";
            confirmButton.className = "inquiry-toggle-button";
            confirmButton.textContent = "この日時で確定する";
            confirmButton.addEventListener("click", function() {
                if (!dateInput.value || dateInput.value < toLocalDateString(new Date())) {
                    alert("今日以降の日付を選択してください。");
                    return;
                }
                updateReservation(reservation.id, {
                    status: "confirmed",
                    confirmedDate: dateInput.value,
                    confirmedSlot: slotSelect.value
                }, confirmButton);
            });

            const rejectButton = document.createElement("button");
            rejectButton.type = "button";
            rejectButton.className = "inquiry-toggle-button";
            rejectButton.textContent = "受付不可にする";
            rejectButton.addEventListener("click", function() {
                updateReservation(reservation.id, { status: "rejected" }, rejectButton);
            });

            actions.appendChild(confirmButton);
            actions.appendChild(rejectButton);
        } else if (reservation.status === "confirmed") {
            const confirmed = document.createElement("p");
            confirmed.className = "inquiry-meta";
            confirmed.textContent =
                "確定：" + reservation.confirmedDate + " " + reservation.confirmedSlot;
            card.appendChild(confirmed);

            const cancelButton = document.createElement("button");
            cancelButton.type = "button";
            cancelButton.className = "inquiry-toggle-button";
            cancelButton.textContent = "予約を取り消す";
            cancelButton.addEventListener("click", function() {
                if (confirm("この予約を取り消しますか？")) {
                    updateReservation(reservation.id, { status: "rejected" }, cancelButton);
                }
            });
            actions.appendChild(cancelButton);
        }

        card.appendChild(actions);
        reservationList.appendChild(card);
    });
}

function showReservations() {
    if (currentRole !== "staff" || !auth.currentUser) {
        return;
    }

    if (stopWatchingReservations) {
        stopWatchingReservations();
    }

    const ownerUid = auth.currentUser.uid;
    stopWatchingReservations = onSnapshot(collection(db, "reservations"), function(snapshot) {
        if (auth.currentUser?.uid !== ownerUid || currentRole !== "staff") {
            return;
        }

        allReservations = snapshot.docs.map(function(reservationDoc) {
            return { id: reservationDoc.id, ...reservationDoc.data() };
        });
        renderReservationAdmin();
    }, function(error) {
        if (auth.currentUser?.uid !== ownerUid || currentRole !== "staff") {
            return;
        }
        console.error("予約取得エラー：", error);
        reservationList.textContent = "予約一覧を取得できませんでした。";
    });
}

async function showAuthenticatedUser(user) {
    appContent.hidden = true;
    sidebarNav.hidden = true;
    currentRole = null;
    showInquiryListBtn.hidden = true;
    showContactBtn.hidden = true;
    showMyReservationsBtn.hidden = true;
    showReservationAdminBtn.hidden = true;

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
        showContactBtn.hidden = role !== "student";
        contactEmail.value = user.email;
        userStatus.textContent = `ログイン中：${user.email}（${role === "staff" ? "事務職員" : "学生"}）`;
        // 学生と職員の両方に一覧ボタンを表示
        showListBtn.hidden = false;
        sidebarNav.hidden = false;

        appContent.hidden = false;
        showPage(registerPage);

        // 学生と職員の両方で落とし物一覧を取得
        showItems();
        if (role === "student") {
            showMyReservationsBtn.hidden = false;
            showMyReservations();
        }
        if (role === "staff") {
            showReservationAdminBtn.hidden = false;
            showReservations();
        }
        // 職員のみ、お問い合わせ管理ボタンと一覧の取得を有効にする
        if (role === "staff") {
            showInquiryListBtn.hidden = false;
            showInquiries();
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

[
    filterCategory,
    filterPlace,
    filterDateFrom,
    filterDateTo,
    filterUploaded,
    filterHasImage,
    sortOrder
].forEach(function(element) {
    const eventName = element.type === "text" ? "input" : "change";
    element.addEventListener(eventName, renderItems);
});

clearFilterBtn.addEventListener("click", function() {
    searchInput.value = "";
    filterCategory.value = "";
    filterPlace.value = "";
    filterDateFrom.value = "";
    filterDateTo.value = "";
    filterUploaded.value = "all";
    filterHasImage.checked = false;
    sortOrder.value = "created-desc";
    renderItems();
});

showContactBtn.addEventListener("click", function() {
    showPage(contactPage);
});

navRegisterBtn.addEventListener("click", function() {
    showPage(registerPage);
});

navListBtn.addEventListener("click", function() {
    showPage(listPage);
});

showMyReservationsBtn.addEventListener("click", function() {
    showPage(myReservationsPage);
});

showReservationAdminBtn.addEventListener("click", function() {
    showPage(reservationAdminPage);
});

backFromReserveBtn.addEventListener("click", function() {
    showPage(detailPage);
});

backFromMyReservationsBtn.addEventListener("click", function() {
    showPage(registerPage);
});

backFromReservationAdminBtn.addEventListener("click", function() {
    showPage(registerPage);
});

reservationFilter.addEventListener("change", renderReservationAdmin);

showInquiryListBtn.addEventListener("click", function() {
    showPage(inquiryListPage);
});

backFromInquiryListBtn.addEventListener("click", function() {
    showPage(registerPage);
});

inquiryFilter.addEventListener("change", renderInquiries);

backFromContactBtn.addEventListener("click", function() {
    showPage(registerPage);
});

contactMessage.addEventListener("input", function() {
    contactCount.textContent = contactMessage.value.length + " / 1000";
});

contactForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    if (!auth.currentUser || (currentRole !== "student" && currentRole !== "staff")) {
        alert("ログインとプロフィール確認が必要です。");
        return;
    }

    const message = contactMessage.value.trim();
    if (!message) {
        alert("お問い合わせ内容を入力してください。");
        return;
    }

    const submitButton = contactForm.querySelector('button[type="submit"]');
    submitButton.disabled = true;

    try {
        await addDoc(collection(db, "inquiries"), {
            uid: auth.currentUser.uid,
            email: auth.currentUser.email,
            role: currentRole,
            type: contactType.value,
            message: message,
            status: "new",
            createdAt: serverTimestamp()
        });

        contactForm.reset();
        contactEmail.value = auth.currentUser.email;
        contactCount.textContent = "0 / 1000";

        alert("お問い合わせを送信しました。");
        showPage(registerPage);
    } catch (error) {
        console.error("お問い合わせ送信エラー：", error);
        alert("送信に失敗しました。時間をおいて再度お試しください。");
    } finally {
        submitButton.disabled = false;
    }
});

form.addEventListener("submit", async function(event) {
    event.preventDefault();

    if (!auth.currentUser || (currentRole !== "student" && currentRole !== "staff")) {
        alert("ログインとプロフィール確認が必要です。");
        return;
    }

    let uploadedImagePath = null;

    try {
        // 写真をアップロード
        const imageData = await uploadImage(selectedImageFile);

        if (imageData) {
            uploadedImagePath = imageData.path;
        }

        // 登録するデータ
        const item = {
            name: document.getElementById("name").value,
            category: document.getElementById("category").value,
            place: document.getElementById("place").value,
            date: document.getElementById("date").value,
            note: document.getElementById("note").value,
            imageUrl: imageData ? imageData.url : null,
            imagePath: imageData ? imageData.path : null,
            createdAt: serverTimestamp()
        };

        const itemRef = await addDoc(
            collection(db, "lost_items"),
            item
        );

        // フォームと写真プレビューをリセット
        form.reset();
        selectedImageFile = null;

        if (previewUrl) {
            URL.revokeObjectURL(previewUrl);
            previewUrl = null;
        }

        imagePreview.src = "";
        imagePreviewArea.hidden = true;

        alert("登録が完了しました！");

        if (currentRole === "staff") {
            await showDetailPage(itemRef.id);
        }

    } catch (error) {
        console.error("登録エラー：", error);

        // Firestore 登録失敗時、アップロード済み写真を削除
        if (uploadedImagePath) {
            const { error: deleteError } = await supabase
                .storage
                .from("lost-item-images")
                .remove([uploadedImagePath]);

            if (deleteError) {
                console.error("写真削除エラー：", deleteError);
            }
        }

        alert("登録に失敗しました。");
    }
});


// ログイン状態を監視
onAuthStateChanged(auth, async function(user) {

    if (user) {
        // ログイン済み
        authSection.hidden = true;
        userSection.hidden = false;

        await showAuthenticatedUser(user);

    } else {
        // ログアウト状態
        authSection.hidden = false;
        userSection.hidden = true;
        appContent.hidden = true;

        currentRole = null;
        allItems = [];

        if (stopWatchingItems) {
            stopWatchingItems();
            stopWatchingItems = null;
        }
        
        allInquiries = [];
        showInquiryListBtn.hidden = true;
        showContactBtn.hidden = true;

        if (stopWatchingInquiries) {
            stopWatchingInquiries();
            stopWatchingInquiries = null;
        }

        userStatus.textContent = "";
        authMessage.textContent = "";
        
        allMyReservations = [];
        allReservations = [];
        reserveTargetItem = null;
        showMyReservationsBtn.hidden = true;
        showReservationAdminBtn.hidden = true;

        if (stopWatchingMyReservations) {
            stopWatchingMyReservations();
            stopWatchingMyReservations = null;
        }
        if (stopWatchingReservations) {
            stopWatchingReservations();
            stopWatchingReservations = null;
        }
    }
});
