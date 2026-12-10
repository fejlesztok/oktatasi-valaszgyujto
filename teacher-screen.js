
// ==========================================
// TANÁRI SCREEN – ADATKEZELÉS
// ==========================================


// 1. HTML-ELEMEK

const participantGrid = document.getElementById("participant-grid");
const sessionInfo = document.getElementById("session-info");
const pagination = document.getElementById("screen-pagination");


// 2. POWER AUTOMATE KAPCSOLAT

const ANSWERS_FLOW_URL = "https://default003fcf5734804f89ac3a530d8d046c.be.environment.api.powerplatform.com:443/powerautomate/automations/direct/cu/09/workflows/fc44d34cb8fc4477975999409ab3c75f/triggers/manual/paths/invoke?api-version=1&sp=%2Ftriggers%2Fmanual%2Frun&sv=1.0&sig=vveIVPZOrK6msJndrO3d7mnLbiYME14zStGu3oAGtQY";


// 3. MUNKAMENET ADATAI

const urlParams = new URLSearchParams(window.location.search);
const sessionId = urlParams.get("sessionId");


// 4. FRISSÍTÉSI BEÁLLÍTÁSOK

const REFRESH_INTERVAL = 3000;
const CARDS_PER_PAGE = 18;

let isFetchingAnswers = false;
let currentPage = 1;
let sessionRecords = [];


// 5. KATEGÓRIÁK ÉS SZÍNEK

const CATEGORY_GROUPS = {

    A: [
        "alkotás, önkifejezés",
        "barátok",
        "család, párkapcsolat",
        "élmények, kikapcsolódás",
        "hivatás",
        "mozgás, sport",
        "önismeret",
        "pénzkeresés",
        "tanulás",
        "társadalmi szerepvállalás"
    ],

    B: [
        "biztonság, kiszámíthatóság",
        "előmenetel, elismerés",
        "munkahelyi kapcsolatok",
        "értékteremtés",
        "kihívás",
        "munkaidő",
        "munkakörnyezet",
        "önmegvalósítás, önkifejezés",
        "pénz",
        "szabadság"
    ]

};


const CATEGORY_COLORS = {

    A: [
        "#E76F51",
        "#F4A261",
        "#E9C46A",
        "#A7C957",
        "#6A994E",
        "#52B69A",
        "#48CAE4",
        "#4895EF",
        "#7B61A8",
        "#C77DFF"
    ],

    B: [
        "#D1495B",
        "#F28482",
        "#F6BD60",
        "#84A59D",
        "#52796F",
        "#577590",
        "#4D908E",
        "#90BE6D",
        "#F8961E",
        "#9B5DE5"
    ]

};


const categoryLookup = new Map();

Object.entries(CATEGORY_GROUPS).forEach(([group, categories]) => {

    categories.forEach((category, index) => {

        categoryLookup.set(category.toLocaleLowerCase("hu"), {
            group,
            index,
            color: CATEGORY_COLORS[group][index]
        });

    });

});


// 6. SEGÉDFÜGGVÉNYEK

function formatQuestionSet(value) {

    if (value === null || value === undefined || value === "") {
        return "Nincs megadva";
    }

    if (typeof value === "string") {
        return value;
    }

    if (Array.isArray(value)) {
        return value
            .map(item => formatQuestionSet(item))
            .join(", ");
    }

    if (typeof value === "object") {

        const label =
            value.Value ??
            value.value ??
            value.Title ??
            value.title ??
            value.Name ??
            value.name ??
            value.Label ??
            value.label;

        if (label !== undefined && label !== null) {
            return String(label);
        }

        return JSON.stringify(value);
    }

    return String(value);
}


// A válasz szövegének kinyerése.

function getWordText(word) {

    if (typeof word === "string") {
        return word.trim();
    }

    if (word && typeof word === "object") {

        const value =
            word.Value ??
            word.value ??
            word.text ??
            word.Title ??
            word.title ??
            word.Name ??
            word.name ??
            word.Label ??
            word.label;

        if (value !== undefined && value !== null) {
            return String(value).trim();
        }

    }

    return String(word ?? "").trim();
}


// A kategória azonosítása a válasz szövege alapján.

function getCategoryData(word) {

    const text = getWordText(word);
    const normalizedText = text.toLocaleLowerCase("hu").trim();

    return categoryLookup.get(normalizedText) ?? null;
}


// A válaszok feldolgozása.

function getInitialWords(record) {

    let words = record.RemainingWords;

    if (!words || words === "") {
        words = record.InitialWords;
    }

    if (typeof words === "string") {

        try {
            words = JSON.parse(words);
        } catch {

            words = words
                .split(",")
                .map(word => word.trim())
                .filter(Boolean);

        }

    }

    if (!Array.isArray(words)) {
        return [];
    }

    return words
        .map(word => ({
            text: getWordText(word),
            category: getCategoryData(word)
        }))
        .filter(word => word.text);

}


// 7. VÁLASZSÁVOK MEGJELENÍTÉSE

function createAnswerItem(word) {

    const item = document.createElement("span");

    item.className = "answer-item";
    item.textContent = word.text;

    const defaultColor = "#64748B";

    const backgroundColor = word.category
        ? word.category.color
        : defaultColor;

    item.style.backgroundColor = backgroundColor;
    item.style.color = "#FFFFFF";

    item.style.display = "flex";
    item.style.alignItems = "center";
    item.style.justifyContent = "center";

    item.style.fontSize = "20px";
    item.style.fontWeight = "600";

    item.style.padding = "12px 18px";
    item.style.minHeight = "48px";

    item.style.borderRadius = "12px";
    item.style.lineHeight = "1.3";

    item.style.whiteSpace = "normal";
    item.style.overflowWrap = "anywhere";
    item.style.textAlign = "center";

    item.style.boxSizing = "border-box";

    return item;

}


// 8. KÁRTYÁK MEGJELENÍTÉSE

function renderSessionAnswers(records) {

    participantGrid.replaceChildren();

    if (!records.length) {

        participantGrid.textContent =
            "Még nem érkezett beküldött válasz ebben a munkamenetben.";

        pagination.replaceChildren();

        return;
    }

    const totalPages = Math.ceil(records.length / CARDS_PER_PAGE);

    currentPage = Math.min(currentPage, totalPages);

    const startIndex = (currentPage - 1) * CARDS_PER_PAGE;

    const visibleRecords = records.slice(
        startIndex,
        startIndex + CARDS_PER_PAGE
    );


    visibleRecords.forEach(record => {

        // KÁRTYA

        const card = document.createElement("article");
        card.className = "participant-card";


        // FEJLÉC

        const header = document.createElement("div");
        header.className = "participant-card-header";


        // Résztvevő sorszáma – fekete körben

        const number = document.createElement("span");
        number.className = "participant-number";

        number.textContent =
            record.ParticipantNumber ?? "–";


        // Válaszkör állapota

        const status = document.createElement("span");
        status.className = "participant-status";

        status.textContent =
            record.RemainingWords ? "Második kör" : "Első kör";


        header.append(number, status);


        // FEJLÉC ALATTI ELVÁLASZTÓ

        const divider = document.createElement("div");
        divider.className = "participant-card-divider";


        // KÁRTYA TARTALMA

        const content = document.createElement("div");
        content.className = "participant-card-content";


        // Kérdésverzió

        const questionSet = document.createElement("p");
        questionSet.className = "participant-question-set";

        questionSet.textContent =
            `Kérdésverzió: ${formatQuestionSet(record.QuestionSet)}`;


        // Válaszok

        const wordList = document.createElement("div");
        wordList.className = "participant-answers";

        const words = getInitialWords(record);

        if (words.length) {

            words.forEach(word => {

                const item = createAnswerItem(word);
                wordList.appendChild(item);

            });

        } else {

            wordList.textContent =
                "A válaszszavak nem olvashatók.";

        }


        content.append(questionSet, wordList);

        card.append(header, divider, content);

        participantGrid.appendChild(card);

    });


    renderPagination(totalPages);

}


// 9. LAPOZÁS

function renderPagination(totalPages) {

    pagination.replaceChildren();

    if (totalPages <= 1) return;


    const previousButton = document.createElement("button");

    previousButton.textContent = "Előző";
    previousButton.disabled = currentPage === 1;

    previousButton.addEventListener("click", () => {

        currentPage--;

        renderSessionAnswers(sessionRecords);

    });


    const pageLabel = document.createElement("span");

    pageLabel.textContent = `${currentPage} / ${totalPages}`;


    const nextButton = document.createElement("button");

    nextButton.textContent = "Következő";
    nextButton.disabled = currentPage === totalPages;

    nextButton.addEventListener("click", () => {

        currentPage++;

        renderSessionAnswers(sessionRecords);

    });


    pagination.append(
        previousButton,
        pageLabel,
        nextButton
    );

}


// 10. ADATLEKÉRDEZÉS

async function updateSessionAnswers() {

    if (isFetchingAnswers) return;

    isFetchingAnswers = true;

    try {

        const response = await fetch(ANSWERS_FLOW_URL, {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                SessionId: sessionId
            })

        });


        if (!response.ok) {
            throw new Error(`HTTP-hiba: ${response.status}`);
        }


        const data = await response.json();


        const records = Array.isArray(data)
            ? data
            : Array.isArray(data.value)
                ? data.value
                : null;


        if (!records) {
            throw new Error("A Flow nem rekordlistát adott vissza.");
        }


        const filteredRecords = records.filter(record =>
            String(record.SessionId ?? "") === String(sessionId)
        );


        filteredRecords.sort((a, b) =>
            Number(a.ParticipantNumber ?? 0) -
            Number(b.ParticipantNumber ?? 0)
        );


        sessionRecords = filteredRecords;

        renderSessionAnswers(sessionRecords);


    } catch (error) {

        console.error(
            "Válaszlekérdezési hiba:",
            error
        );

    } finally {

        isFetchingAnswers = false;

    }

}


// 11. INDÍTÁS

if (!sessionId) {

    sessionInfo.textContent =
        "Nincs kiválasztott munkamenet.";

    participantGrid.textContent =
        "A Tanári Screen megnyitásához szükség van egy SessionId azonosítóra.";

} else if (!ANSWERS_FLOW_URL || ANSWERS_FLOW_URL === "A_JELENLEGI_POWER_AUTOMATE_URL") {

    sessionInfo.textContent =
        `Munkamenet: ${sessionId}`;

    participantGrid.textContent =
        "A válaszlekérdezés konfigurációja még nincs beállítva.";

} else {

    sessionInfo.textContent =
        `Munkamenet: ${sessionId}`;

    updateSessionAnswers();

    setInterval(
        updateSessionAnswers,
        REFRESH_INTERVAL
    );

}
