const controllerIdElement = document.getElementById('controllerId');
const params = new URLSearchParams(window.location.search);
let controllerId = params.get('id');

// Generate controller id and append to URL if not given
if (!controllerId) {
    controllerId = 'web-' + Math.random().toString(36).substring(2, 8);
    params.set('id', controllerId);
    window.history.replaceState({}, '', `${window.location.pathname}?${params.toString()}`);
}
controllerIdElement.innerText = controllerId;

function updateLCD(textLine1, textLine2, textLine3,textLine4) {
    document.querySelectorAll('.lcd-line')[0].textContent = textLine1;
    document.querySelectorAll('.lcd-line')[1].textContent = textLine2;
    document.querySelectorAll('.lcd-line')[2].textContent = textLine3;
    document.querySelectorAll(`.lcd-line`)[3].textContent=textLine4||``;
}

updateLCD('Welcome', 'to', 'Simon');



function playTone(frequency, duration = 300) {
    const context = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = context.createOscillator();
    const gainNode = context.createGain();

    oscillator.type = 'sine';
    oscillator.frequency.value = frequency;
    oscillator.connect(gainNode);
    gainNode.connect(context.destination);

    oscillator.start();
    setTimeout(() => {
        oscillator.stop();
        context.close();
    }, duration);
}

async function playColorSequence(colors) {
    isPlayerTurn= false;
    for (const color of colors) {
        const button = document.querySelector(`.color-button[data-color = "${color}"]`);
        if (button) {
            button.classList.add("active");
            const tone = parseInt(button.getAttribute("data-tone"), 10);
            playTone(tone);
            await new Promise(resolve => setTimeout(resolve, 400));
            button.classList.remove("active");
            await new Promise(resolve => setTimeout(resolve, 100));
        }
    }
    beginInputTime=Date.now()
}

const demoButton = document.createElement("button");
demoButton.textContent = "Start Game";
demoButton.id = 'demo-button';
document.body.appendChild(demoButton);
demoButton.addEventListener('click', startDemo);
let isPlayerTurn= false
let beginInputTime;
let endInputTime;
let playerScore =0;
const demoGame = {
    currentSequence: [],
    expectedIndex: 0,
    playtime: 0,
    round: 0,
    isRunning: false,
    currentIntervalId: null
};

function startDemo() {
    demoButton.disabled = true;
    demoGame.isRunning = true;
    demoGame.currentSequence = [getRandomColor()];
    demoGame.playtime = 0;
    demoGame.round = 1;
    demoGame.expectedIndex = 0;

    handleSequence();
}

const colors = ["green", "red", "yellow", "blue"];

function getRandomColor() {
    return colors[Math.floor(Math.random() * colors.length)];
}

document.querySelectorAll('.color-button').forEach(button => {
    button.addEventListener('click', async (event) => {
        if (!demoGame.isRunning || !isPlayerTurn) return;

        const color = event.target.getAttribute('data-color');
        // Wrong color pressed? => End demo
        if (color !== demoGame.currentSequence[demoGame.expectedIndex]) {
            endInputTime=Date.now();
            let duration= endInputTime-beginInputTime;
            demoGame.playtime+=duration;
            clearInterval(demoGame.currentIntervalId);
            updateLCD(`Game OVER !`,`GameRound ${demoGame.round}`, `TotalMoveTime: ${formatMillis(demoGame.playtime)}s`,  `Score: ${playerScore}`);
           reset();
        } else {
            demoGame.expectedIndex++;
            // End of sequence? => Start next sequence with one more color
            if (demoGame.expectedIndex === demoGame.currentSequence.length) {
                endInputTime= Date.now()
                let duration= endInputTime-beginInputTime;
                demoGame.playtime+=duration;
               playerScore+= calculateScore(demoGame.round,duration)
                isPlayerTurn=false;
                nextRound();

            }
        }
    });
});
function calculateInputTimeLimit(sequenceLen) {
    const basePerColor = 2.0;    // Start: 2 Sekunden pro Farbe
    const decay = 0.9;           // wird 10% kürzer pro Stufe
    const timePerColor = basePerColor * Math.pow(decay, sequenceLen - 1);
    return sequenceLen * timePerColor * 1000;
}


function handleSequence(){
    playColorSequence(demoGame.currentSequence);
    isPlayerTurn=true;
   let maxTime= Math.floor(calculateInputTimeLimit(demoGame.currentSequence.length)/1000);
   let  timeLeft= maxTime;
   updateLCD(`GameRound${demoGame.round}`,'YOUR TURN',`time${maxTime}`, `left${timeLeft}`);

   demoGame.currentIntervalId= setInterval(() =>{
       timeLeft--;
       showCountdownOnDisplay(timeLeft);
       if(timeLeft <=0){
               handleFailure();

       }
   } ,1000)
}

async function nextRound(){
    clearInterval( demoGame.currentIntervalId)
    await new Promise(resolve => setTimeout(resolve, 1000));

    demoGame.currentSequence.push(getRandomColor());
    demoGame.expectedIndex = 0;
    demoGame.round++;
    handleSequence()
}
function formatMillis(millis) {
    const totalSeconds = Math.floor(millis / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    return (
        `${hours.toString().padStart(2, "0")}:` +
        `${minutes.toString().padStart(2, "0")}:` +
        `${seconds.toString().padStart(2, "0")}`
    );
}


// Show countdown on display
function showCountdownOnDisplay(timeLeft) {
    const lines = document.querySelectorAll('.lcd-line');
    lines[3].textContent = timeLeft ? `${timeLeft}s` : '';
}

function  handleFailure(){
    clearInterval(demoGame.currentIntervalId);
    updateLCD("Eingabe nicht Abgeschlossen", ' Game over!', `MaxTime ${formatMillis(demoGame.playtime)}s`, `Score: ${playerScore}`);
    demoButton.disabled = false;
    demoGame.isRunning = false;
    isPlayerTurn= false;
}
function calculateScore(round, reactionTimeMillis) {
    const maxReactionTime = 3000;

    if (reactionTimeMillis > maxReactionTime) return 0;

    // Punkte = Rundenfaktor * Zeitbonus
    let baseScore = round * 10;

    // Zeitbonus (0.0 bis 1.0)
    let timeFactor = (maxReactionTime - reactionTimeMillis) / maxReactionTime;

    return Math.floor(baseScore * timeFactor);
}

function reset(){
    demoButton.disabled = false;
    demoGame.isRunning = false;
    isPlayerTurn= false;
    demoGame.playtime=0;
    playerScore=0;
}