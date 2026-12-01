// ==========================================
// TANÁRI SCREEN – ALAPBEÁLLÍTÁSOK
// ==========================================


// 1. HTML-ELEMEK

const participantGrid = document.getElementById("participant-grid");
const sessionInfo = document.getElementById("session-info");
const pagination = document.getElementById("screen-pagination");


// 2. MUNKAMENET ADATAI

const urlParams = new URLSearchParams(window.location.search);

const sessionId = urlParams.get("sessionId");


// 3. FRISSÍTÉSI BEÁLLÍTÁSOK

const REFRESH_INTERVAL = 3000;

let refreshTimer = null;
let isFetchingAnswers = false;
let currentPage = 1;

const CARDS_PER_PAGE = 18;


// 4. INDULÁSI ELLENŐRZÉS

if (!sessionId) {

    sessionInfo.textContent = "Nincs kiválasztott munkamenet.";

    participantGrid.textContent =
        "A Tanári Screen megnyitásához szükség van egy SessionId azonosítóra.";

} else {

    sessionInfo.textContent = `Munkamenet: ${sessionId}`;

}