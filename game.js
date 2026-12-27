const CATEGORIES = [
    {id:"maantieto", name:"Geography"},
    {id:"yleistieto", name:"General knowledge"},
    {id:"historia", name:"History"},
    {id:"taide ja kulttuuri", name:"Art and culture"},
    {id:"tiede", name:"Science"},
    {id:"urheilu", name:"Sports"}
]

const BOARD_SIZE = 18;
const API_URL = "https://oma-trivia-api-0f8ffa1eed2e.herokuapp.com/api/questions";
const boardElement = document.querySelector("#board");
const headerElement = document.querySelector("#game-header")
const diceElement = document.querySelector("#dice");
const rollButton = document.querySelector("#roll-button");
const startButton = document.querySelector("#start-button");
const timeText = document.querySelector("#time-text");
const playerQuestionUI = {
    panel: document.querySelector("#player-question-panel"),
    category: document.querySelector("#player-question-category"),
    text: document.querySelector("#player-question-text"),
    answers: document.querySelector("#player-answers"),
    feedback: document.querySelector("#player-feedback")
};

const aiQuestionUI = {
    panel: document.querySelector("#ai-question-panel"),
    category: document.querySelector("#ai-question-category"),
    text: document.querySelector("#ai-question-text"),
    answers: document.querySelector("#ai-answers"),
    feedback: document.querySelector("#ai-feedback")
};
const playerCategoryCount = document.querySelector("#player-category-count");
const playerCategories = document.querySelector("#player-categories");
const aiCategoryCount = document.querySelector("#ai-category-count");
const aiCategories = document.querySelector("#ai-categories");
const turnName = document.querySelector("#turn-name");
const aiLevelSelect = document.querySelector("#ai-level");
const gameState = {
    player: {
        name: "Player",
        position: 0,
        collectedCategories: new Set()
    },
    ai: {
        name: "AI",
        position: 0,
        collectedCategories: new Set()
    },
    currentTurn: "player"
};

let canRollDice = false;
let gameEnded = false;
const gameModeSelect = document.querySelector("#p-count");
const opponentName = document.querySelector("#opponent-name");
const opponentImage = document.querySelector("#opponent-image");
rollButton.addEventListener("click", rollDice);
startButton.addEventListener("click", () => { updateParticipantLabels(); rollDice("start"); });
createBoard();
updateTokens();
updatePlayerCard();
updateAiCard();
updateTurnUI();
let timerStopped = true;

function getBoardDimensions() {
    if (window.innerWidth <= 1350) {
        return { cols: 5, rows: 6 };
    }
    return { cols: 7, rows: 4 };
}

function isTwoPlayerMode() {
    return gameModeSelect.value === "2";
}

function updateParticipantLabels() {
    const twoPlayers = isTwoPlayerMode();
    gameState.player.name = twoPlayers ? "Player 1" : "Player";
    gameState.ai.name = twoPlayers ? "Player 2" : "AI";
    document.querySelector("#player-name").textContent = gameState.player.name;
    opponentName.textContent = gameState.ai.name;
    opponentImage.src = twoPlayers ? "./graphics/player2.png" : "./graphics/ai.png";
    opponentImage.classList.add(twoPlayers ? "player-image" : "ai-image");
    opponentImage.classList.remove(twoPlayers ? "ai-image" : "player-image");
    document.getElementById("ai-level").style.display = twoPlayers ? "none" : "";
    document.getElementById("ai-label").style.display = twoPlayers ? "none" : "";
}

gameModeSelect.addEventListener("change", updateParticipantLabels);
updateParticipantLabels();

function createBoardCoordinates(cols, rows){
    const coordinates = [];

    for(let column = 1; column <= cols; column += 1){
        coordinates.push({row:1, column});
    }

    for(let row = 2; row <= rows; row += 1){
        coordinates.push({row, column: cols});
    }

    for(let column = cols - 1; column >= 1; column -= 1){
        coordinates.push({row: rows, column});
    }

    for(let row = rows - 1; row >= 2; row -= 1){
        coordinates.push({row, column: 1});
    }

    return coordinates;
}

function positionBoardSpaces() {
    const { cols, rows } = getBoardDimensions();
    const coordinates = createBoardCoordinates(cols, rows);
    const spaces = boardElement.querySelectorAll(".space");

    spaces.forEach((space, index) => {
        const coordinate = coordinates[index];
        if (coordinate) {
            space.style.gridColumn = coordinate.column;
            space.style.gridRow = coordinate.row;
        }
    });
}

function createBoard(){
    boardElement.innerHTML = "";

    for(let index = 0; index < BOARD_SIZE; index +=1){
        const category = CATEGORIES[index % CATEGORIES.length];
        const space = document.createElement("div");
        space.className = "space";
        space.dataset.spaceIndex = index;
        space.dataset.category = category.id;
        space.textContent = category.name;
        boardElement.append(space);
    }
    positionBoardSpaces();
}
window.addEventListener("resize", positionBoardSpaces);

function updateTokens() {
    document.querySelectorAll(".token").forEach((token) => {
        token.remove();
    });
    addToken(gameState.player.position, isTwoPlayerMode() ? "P1" : "P", "player-token");
    addToken(gameState.ai.position, isTwoPlayerMode() ? "P2" : "AI", "ai-token");
}

function scrollToBottom() {
    const ui = gameState.currentTurn === "player" ? playerQuestionUI : aiQuestionUI;
    ui.panel.scrollIntoView({ behavior: "smooth", block: "end" });
}

function addToken(position, text, className) {
    const space = document.querySelector(`[data-space-index="${position}"]`);
    if (!space){
        return;
    }
    const token = document.createElement("span");
    token.className = `token ${className}`;
    token.textContent = text;
    space.append(token);
}

async function rollDice(start) {
    if (start === "start"){
        startButton.disabled = true;
        document.getElementById("difficulty").disabled = true;
        document.getElementById("ai-level").disabled = true;
        document.getElementById("range").disabled = true;
        document.getElementById("language").disabled = true;
        document.getElementById("p-count").disabled = true;
    }
    if ((!canRollDice && start !== "start") || gameEnded || (gameState.currentTurn !== "player" && !(isTwoPlayerMode() && gameState.currentTurn === "ai"))){
        return;
    } else {
        canRollDice = false;
        rollButton.disabled = true;
        console.log("Rolled dice! :O");
        const result = Math.floor(Math.random() * 6) + 1;
        console.log(result);

        for (let roll = 0; roll < 10; roll += 1) {
            diceElement.textContent = Math.floor(Math.random() * 6) + 1;
            await new Promise(resolve => setTimeout(resolve, 80));
        }

        diceElement.textContent = result;
        await new Promise(resolve => setTimeout(resolve, 300));
        if (gameState.currentTurn === "player") {
            await movePlayer(result);
        } else {
            await moveSecondPlayer(result);
        }
    }
}

function updateTurnUI() {
    const twoPlayers = isTwoPlayerMode();
    if (gameState.currentTurn === "player") {
        turnName.textContent = twoPlayers ? "Player 1" : "Player";
        rollButton.disabled = !canRollDice;
    } else if (gameState.currentTurn === "ai") {
        turnName.textContent = twoPlayers ? "Player 2" : "AI";
        rollButton.disabled = !twoPlayers || !canRollDice;
    } else {
        rollButton.disabled = true;
    }
}

async function moveSecondPlayer(steps) {
    let category;
    for (let stepsMoved = 0; stepsMoved < steps; stepsMoved += 1) {
        gameState.ai.position = (gameState.ai.position + 1) % BOARD_SIZE;
        updateTokens();
        category = getCategoryAtPosition(gameState.ai.position);
        aiQuestionUI.category.textContent = category.name;
        await wait(300);
    }

    hideQuestionPanels();
    aiQuestionUI.panel.classList.remove("hidden");
    aiQuestionUI.category.textContent = category.name;
    aiQuestionUI.text.textContent = "Generating question...";
    aiQuestionUI.answers.innerHTML = "";
    aiQuestionUI.feedback.textContent = "";
    try {
        const question = await fetchQuestion(category.id);
        showSecondPlayerQuestion(question, category);
    } catch (error) {
        aiQuestionUI.text.textContent = "Question load failed!";
        aiQuestionUI.feedback.textContent = error.message;
        canRollDice = true;
        updateTurnUI();
    }
}

function showSecondPlayerQuestion(question, category) {
    hideQuestionPanels();
    aiQuestionUI.panel.classList.remove("hidden");
    aiQuestionUI.category.textContent = category.name;
    aiQuestionUI.text.textContent = question.question;
    aiQuestionUI.answers.innerHTML = "";
    aiQuestionUI.feedback.textContent = "";

    question.answers.forEach((answer, index) => {
        const button = document.createElement("button");
        button.className = "answerButton";
        button.textContent = answer;
        button.addEventListener("click", () => {
            checkSecondPlayerAnswer(index, question, category);
        });
        aiQuestionUI.answers.append(button);
    });
    scrollToBottom()
    timerStopped = false;
    startTimer(2, question);
}

function checkSecondPlayerAnswer(selectedIndex, question, category) {
    timerStopped = true;
    const isCorrect = selectedIndex === question.correctAnswer;
    const buttons = aiQuestionUI.answers.querySelectorAll(".answerButton");
    buttons.forEach(button => button.disabled = true);

    if (!isCorrect) {
        buttons[selectedIndex].classList.add("incorrect");
    }

    buttons[question.correctAnswer].classList.add("correct");
    const explanation = question.explanation ? " " + question.explanation : "";

    if (isCorrect) {
        gameState.ai.collectedCategories.add(category.id);
        updateAiCard();
        aiQuestionUI.feedback.textContent = "Correct!" + explanation;
        if (hasWon(gameState.ai)) {
            endGame(gameState.ai.name);
            return;
        }
        gameState.currentTurn = "ai";
    } else {
        aiQuestionUI.feedback.textContent = "Incorrect! The correct answer was " + question.answers[question.correctAnswer] + ". " + question.explanation + " Player 1's turn!";
        gameState.currentTurn = "player";
    }
    canRollDice = true;
    updateTurnUI();
}

function hideQuestionPanels() {
    playerQuestionUI.panel.classList.add("hidden");
    aiQuestionUI.panel.classList.add("hidden");
}

async function movePlayer(steps){
    const player = gameState.player;
    let category;

    for (let stepsMoved = 0; stepsMoved < steps; stepsMoved += 1) {
        player.position = (player.position + 1) % BOARD_SIZE;
        updateTokens();
        category = getCategoryAtPosition(player.position);
        playerQuestionUI.category.textContent = category.name;
        await new Promise(resolve => setTimeout(resolve, 300));
    }
    hideQuestionPanels();
    playerQuestionUI.panel.classList.remove("hidden");
    playerQuestionUI.category.textContent = category.name;
    playerQuestionUI.text.textContent = "Generating question...";
    playerQuestionUI.answers.innerHTML = "";
    playerQuestionUI.feedback.textContent = "";
    try {
        const question = await fetchQuestion(category.id);
        console.log(question);
        showPlayerQuestion(question, category);
    } catch(error) {
        console.log(error);
        playerQuestionUI.text.textContent = "ABORT MISSION: " + error + " (Question load failed!)";
        if (error.status === 429){
            playerQuestionUI.feedback.textContent = "Too many requests, wait a few minutes and try again";
        } else {
            playerQuestionUI.feedback.textContent = error.message;
        }
        canRollDice = true;
        updateTurnUI();
    }
}

function showPlayerQuestion(question, category){
    hideQuestionPanels();
    playerQuestionUI.panel.classList.remove("hidden");
    playerQuestionUI.category.textContent = category.name;
    playerQuestionUI.text.textContent = question.question;
    playerQuestionUI.answers.innerHTML = "";
    playerQuestionUI.feedback.textContent = "";

    question.answers.forEach((answer, index)=>{
        const button = document.createElement("button");
        button.className = "answerButton";
        button.textContent = answer;
        button.addEventListener("click", () => {
            checkPlayerAnswer(index, question, category);
        });
        playerQuestionUI.answers.append(button);
    });
    scrollToBottom()
    timerStopped = false;
    startTimer(1, question);
}


function checkPlayerAnswer(selectedIndex, question, category) {
    timerStopped = true;
    const isCorrect = selectedIndex === question.correctAnswer;
    const buttons = playerQuestionUI.answers.querySelectorAll(".answerButton");
    buttons.forEach((button) => {
        button.disabled = true;
    });

    if (!isCorrect) {
        buttons[selectedIndex].classList.add("incorrect");
    }
    buttons[question.correctAnswer].classList.add("correct");
    const explanation = question.explanation ? " " + question.explanation : "";

    if (isCorrect) {
        gameState.player.collectedCategories.add(category.id);
        playerQuestionUI.feedback.textContent = "Correct!" + explanation;
        updatePlayerCard();

        if (hasWon(gameState.player)) {
            endGame(gameState.player.name);
            return;
        }

        gameState.currentTurn = "player";
        canRollDice = true;
        updateTurnUI();
        return;
    }
    const correctAnswerText = question.answers[question.correctAnswer];
    playerQuestionUI.feedback.textContent = "Incorrect, the correct answer was " + correctAnswerText + ". " + question.explanation + " " + gameState.ai.name + "'s turn!";
    gameState.currentTurn = "ai";
    canRollDice = isTwoPlayerMode();
    updateTurnUI();
    if (!isTwoPlayerMode()) { setTimeout(() => { playAiTurn(); }, 5000); } }

function updateCategoryCard(participant, countElement, categoriesElement) {
    categoriesElement.innerHTML = "";
    countElement.textContent = `${participant.collectedCategories.size} / ${CATEGORIES.length}`;

    CATEGORIES.forEach((category) => {
        const chip = document.createElement("span");
        chip.className = "category-chip";
        chip.dataset.category = category.id;
        chip.textContent = category.name;

        if (participant.collectedCategories.has(category.id)) {
            chip.classList.add("collected");
        }

        categoriesElement.append(chip);
    });
}

async function startTimer(player, question){
    const ui = player === 1 ? playerQuestionUI : aiQuestionUI;
        for(var i = 15; i >= 0; i--){
            if (timerStopped) {
                timeText.style.color = "black";
                timeText.textContent = "Time remaining: 15s/15s";
                return;
            }
            if (i <= 5){
                timeText.style.color = "red";
            } else {
                timeText.style.color = "black";
            }
            if (i === 0){
                timerStopped = true;
                timeText.textContent = "Time's up!";
                playerQuestionUI.text.textContent = "Time's up!";
                const buttons = ui.answers.querySelectorAll(".answerButton");
                buttons.forEach(button => button.disabled = true);
                buttons[question.correctAnswer].classList.add("correct");
                ui.feedback.textContent = "The correct answer was " + question.answers[question.correctAnswer] + ".";

                if (player === 1){
                    gameState.currentTurn = "ai";
                } else {
                    gameState.currentTurn = "player";
                }
                canRollDice = isTwoPlayerMode();
                updateTurnUI();
                if (player === 1 && !isTwoPlayerMode()) {
                    setTimeout(() => playAiTurn(), 5000);
                }
                return;
            } 
                timeText.textContent = "Time remaining: " + i + "s/15s";
                await wait(1000);
        }
}

function updatePlayerCard() {
    updateCategoryCard(gameState.player, playerCategoryCount, playerCategories);
}

function updateAiCard() {
    updateCategoryCard(gameState.ai, aiCategoryCount, aiCategories);
}

function hasWon(participant) {
    return participant.collectedCategories.size === CATEGORIES.length;
}

function endGame(winnerName) {
    gameEnded = true;
    canRollDice = false;
    gameState.currentTurn = "gameOver";
    rollButton.disabled = true;
    hideQuestionPanels();
    turnName.textContent = `${winnerName} wins!`;
    alert(`${winnerName} won the game!`);
    const button = document.createElement("button");
    button.className = "answerButton";
    button.textContent = "New game?";
        button.addEventListener("click", () => {
            window.location.reload();
        });
    headerElement.append(button);
}


function getCategoryAtPosition(position){
    return CATEGORIES[position % CATEGORIES.length];
}

const difficultySelect = document.getElementById("difficulty");
const ageGroup = document.getElementById("range");
const language = document.getElementById("language");
const QUESTION_CACHE_STORAGE_KEY = "trivialPursuitQuestionCache:v1";
let questionCache = {};

try {
    const saved = JSON.parse(localStorage.getItem(QUESTION_CACHE_STORAGE_KEY) || "{}");
    if (saved && typeof saved === "object" && !Array.isArray(saved)) {
        questionCache = saved;
    }
} catch {}

function saveQuestionCache() {
    try {
        localStorage.setItem(QUESTION_CACHE_STORAGE_KEY, JSON.stringify(questionCache));
    } catch (error) {
        console.warn("Could not save question cache:", error);
    }
}

async function fetchQuestion(category) {
    const cacheKey = JSON.stringify([category, difficultySelect.value, ageGroup.value, language.value]);
    if (!Array.isArray(questionCache[cacheKey])) {
        questionCache[cacheKey] = [];
    }

    if (questionCache[cacheKey].length === 0) {
        const response = await fetch(API_URL,{
            method: "POST",
            headers: {
                "Content-Type":"application/json"
            },
            body: JSON.stringify({
                category: category,
                difficulty: difficultySelect.value,
                ageGroup: ageGroup.value,
                count: 4,
                language: language.value
            })
        });

        if (!response.ok){
            let error = new Error(`Question search failed with error: (${response.status})`);
            error.status = response.status;
            throw error;
        }

        const data = await response.json();
        console.log(data);
        if (!Array.isArray(data.questions) || !data.questions.length) {
            throw new Error("Backend didn't return any questions.");
        }
        questionCache[cacheKey] = data.questions.map(randomizeAnswers);
        saveQuestionCache();
    }
    const question = questionCache[cacheKey].shift();
    saveQuestionCache();
    return question;
}

function randomizeAnswers(question) {
    const answers = question.answers.map((text, originalIndex) => ({ text, originalIndex }));

    for (let i = answers.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [answers[i], answers[j]] = [answers[j], answers[i]];
    }

    return { ...question, answers: answers.map(answer => answer.text), correctAnswer: answers.findIndex(answer => answer.originalIndex === question.correctAnswer) };
}

const AI_LEVELS = {
    aloittelija: 0.35,
    keskitaso: 0.60,
    asiantuntija: 0.85
};

function getAiSuccessRate() {
    const selectedLevel = aiLevelSelect.value;
    return AI_LEVELS[selectedLevel] ?? 0.60;
}

function wait(milliseconds) {
    return new Promise((resolve) => {
        setTimeout(resolve, milliseconds);
    });
}

async function playAiTurn() {
    if (gameState.currentTurn !== "ai" || gameEnded) {
        return;
    }

    hideQuestionPanels();
    const result = Math.floor(Math.random() * 6) + 1;
    for (let roll = 0; roll < 10; roll += 1) {
        diceElement.textContent = Math.floor(Math.random() * 6) + 1;
        await new Promise(resolve => setTimeout(resolve, 80));
    }
    await wait(700);
    await moveAi(result);
}

let category;
async function moveAi(steps) {
    for (let stepsMoved = 0; stepsMoved < steps; stepsMoved += 1) {
        gameState.ai.position = (gameState.ai.position + 1) % BOARD_SIZE;
        updateTokens();
        category = getCategoryAtPosition(gameState.ai.position);
        aiQuestionUI.category.textContent = category.name;
        await new Promise(resolve => setTimeout(resolve, 300));
    }
    aiQuestionUI.panel.classList.remove("hidden");
    aiQuestionUI.category.textContent = category.name;
    aiQuestionUI.text.textContent = "Generating question...";
    aiQuestionUI.answers.innerHTML = "";
    aiQuestionUI.feedback.textContent = "";

    try {
        const question = await fetchQuestion(category.id);
        showAiQuestion(question, category);
        await wait(2300);
        await answerAiQuestion(question, category);
    } catch (error) {
        console.error(error);
        if (error.status === 429){
            aiQuestionUI.text.textContent = "Question load failed! Too many requests, wait a few minutes and try again";
        } else{
            aiQuestionUI.text.textContent = "Question load failed!";
        }
        aiQuestionUI.feedback.textContent = error.message;
        await wait(2300);
        gameState.currentTurn = "player";
        canRollDice = true;
        hideQuestionPanels();
        updateTurnUI();
    }
}


function showAiQuestion(question, category) {
    hideQuestionPanels();
    aiQuestionUI.panel.classList.remove("hidden");
    aiQuestionUI.category.textContent = category.name;
    aiQuestionUI.text.textContent = question.question;
    aiQuestionUI.answers.innerHTML = "";
    aiQuestionUI.feedback.textContent = "AI is thinking...";

    question.answers.forEach((answer) => {
        const button = document.createElement("button");
        button.className = "answerButton";
        button.textContent = answer;
        button.disabled = true;
        aiQuestionUI.answers.append(button);
    });
    scrollToBottom()
    timerStopped = false;
    startTimer(2, question);
}


function chooseAiAnswer(question, aiWasCorrect) {
    if (aiWasCorrect) {
        return question.correctAnswer;
    }

    const wrongIndexes = question.answers .map((answer, index) => index).filter((index) => index !== question.correctAnswer);
    if (wrongIndexes.length === 0) {
        return question.correctAnswer;
    }

    const randomIndex = Math.floor(Math.random() * wrongIndexes.length);
    return wrongIndexes[randomIndex];
}


async function answerAiQuestion(question, category) {
    timerStopped = true;
    if (gameEnded || gameState.currentTurn !== "ai") {
        return;
    }

    const successRate = getAiSuccessRate();
    const aiWasCorrect = Math.random() < successRate;
    const selectedIndex = chooseAiAnswer(question, aiWasCorrect);
    const buttons = aiQuestionUI.answers.querySelectorAll(".answerButton");

    buttons[selectedIndex].classList.add(aiWasCorrect ? "correct" : "incorrect");
    buttons[question.correctAnswer].classList.add("correct");

    if (aiWasCorrect) {
        gameState.ai.collectedCategories.add(category.id);
        updateAiCard();
        aiQuestionUI.feedback.textContent = "AI answered correctly and gets another turn! " + question.explanation;

        if (hasWon(gameState.ai)) {
            endGame(gameState.ai.name);
            return;
        }

        gameState.currentTurn = "ai";
        await wait(5000);
        playAiTurn();
        return;
    }

    const correctAnswerText = question.answers[question.correctAnswer];
    aiQuestionUI.feedback.textContent = "AI answered incorrectly. The correct answer was " + correctAnswerText + ". " + question.explanation + " Your turn!";
    gameState.currentTurn = "player";
    await wait(5000);
    hideQuestionPanels();
    canRollDice = true;
    updateTurnUI();
}