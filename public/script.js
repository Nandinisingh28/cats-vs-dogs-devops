
const elements = {
    catCount: document.getElementById("cat-count"),
    dogCount: document.getElementById("dog-count"),

    totalVotes: document.getElementById("total-votes"),

    catPercentage: document.getElementById("cat-percentage"),
    dogPercentage: document.getElementById("dog-percentage"),

    catBar: document.getElementById("cat-bar"),
    dogBar: document.getElementById("dog-bar"),

    resultMessage: document.getElementById("result-message"),

    version: document.getElementById("app-version"),
    mode: document.getElementById("app-mode"),
    instance: document.getElementById("app-instance"),

    healthBadge: document.getElementById("health-badge"),
    healthText: document.getElementById("health-text"),

    toast: document.getElementById("toast"),
    toastIcon: document.getElementById("toast-icon"),
    toastTitle: document.getElementById("toast-title"),
    toastMessage: document.getElementById("toast-message")
};

const voteButtons = document.querySelectorAll(".vote-button");

let toastTimer;
let votingInProgress = false;


// API request helper

async function apiRequest(endpoint, options = {}) {

    const response = await fetch(endpoint, {
        cache: "no-store",
        ...options
    });

    if (!response.ok) {
        throw new Error(`Request failed: ${response.status}`);
    }

    return response.json();
}


// Animate the voting counter

function animateCounter(element) {

    element.classList.remove("count-animation");

    void element.offsetWidth;

    element.classList.add("count-animation");
}


// Update voting statistics

function updateVotes(data) {

    const cats = Number(data.cats) || 0;
    const dogs = Number(data.dogs) || 0;

    const total = cats + dogs;

    const catPercent = total
        ? Math.round((cats / total) * 100)
        : 0;

    const dogPercent = total
        ? 100 - catPercent
        : 0;

    elements.catCount.textContent = cats.toLocaleString();

    elements.dogCount.textContent = dogs.toLocaleString();

    elements.totalVotes.textContent = total.toLocaleString();

    elements.catPercentage.textContent = `${catPercent}%`;

    elements.dogPercentage.textContent = `${dogPercent}%`;

    elements.catBar.style.width =
        total ? `${catPercent}%` : "50%";

    elements.dogBar.style.width =
        total ? `${dogPercent}%` : "50%";

    document.querySelector(".result-track")
        .setAttribute("aria-valuenow", catPercent);

    if (total === 0) {

        elements.resultMessage.textContent =
            "Be the first to cast your vote.";

    } else if (cats > dogs) {

        elements.resultMessage.textContent =
            `Team Cat is leading by ${cats - dogs} vote(s).`;

    } else if (dogs > cats) {

        elements.resultMessage.textContent =
            `Team Dog is leading by ${dogs - cats} vote(s).`;

    } else {

        elements.resultMessage.textContent =
            "It's a tie! Every vote counts.";

    }
}


// Toast feedback

function showToast(title, message, isError = false) {

    clearTimeout(toastTimer);

    elements.toastTitle.textContent = title;

    elements.toastMessage.textContent = message;

    elements.toastIcon.textContent = isError ? "!" : "✓";

    elements.toast.classList.toggle("error", isError);

    elements.toast.classList.add("show");

    toastTimer = setTimeout(() => {

        elements.toast.classList.remove("show");

    }, 3200);
}


// Retrieve existing votes

async function loadVotes() {

    if (votingInProgress) {
        return;
    }

    try {

        const data = await apiRequest("/api/votes");

        if (!votingInProgress) {
            updateVotes(data);
        }

    } catch (error) {

        console.error("Unable to retrieve votes:", error);

        elements.resultMessage.textContent =
            "Voting statistics are temporarily unavailable.";

    }
}


// Submit a vote

async function submitVote(animal) {

    if (votingInProgress) {
        return;
    }

    votingInProgress = true;

    voteButtons.forEach(button => {
        button.disabled = true;
    });

    try {

        const data = await apiRequest(
            `/api/vote/${animal}`,
            {
                method: "POST"
            }
        );

        updateVotes(data);

        if (animal === "cats") {

            animateCounter(elements.catCount);

            showToast(
                "You're Team Cat!",
                "Your vote has been recorded."
            );

        } else {

            animateCounter(elements.dogCount);

            showToast(
                "You're Team Dog!",
                "Your vote has been recorded."
            );

        }

    } catch (error) {

        console.error("Voting failed:", error);

        showToast(
            "Vote not recorded",
            "Please try again in a moment.",
            true
        );

    } finally {

        votingInProgress = false;

        voteButtons.forEach(button => {
            button.disabled = false;
        });

    }
}


// Application information

async function loadApplicationInfo() {

    try {

        const data = await apiRequest("/api/info");

        elements.version.textContent = data.version;

        elements.mode.textContent = data.mode;

        elements.instance.textContent = data.pod;

        document.title =
            `The Paw Poll — ${data.title || "Cats vs Dogs"}`;

    } catch (error) {

        console.error("Unable to retrieve app information:", error);

        elements.version.textContent = "Unavailable";

        elements.mode.textContent = "Unavailable";

        elements.instance.textContent = "Unavailable";

    }
}


// Health monitoring

async function checkHealth() {

    try {

        const data = await apiRequest("/health");

        if (data.status !== "healthy") {
            throw new Error("Application is unhealthy");
        }

        elements.healthBadge.className = "health-badge";

        elements.healthText.textContent = "System operational";

    } catch (error) {

        elements.healthBadge.className =
            "health-badge unhealthy";

        elements.healthText.textContent =
            "System unavailable";

    }
}


// Register button interactions

voteButtons.forEach(button => {

    button.addEventListener("click", () => {

        submitVote(button.dataset.animal);

    });

});


// Initial application load

async function initializeApplication() {

    await Promise.allSettled([
        loadVotes(),
        loadApplicationInfo(),
        checkHealth()
    ]);

}

initializeApplication();


// Refresh health and deployment information

setInterval(checkHealth, 10000);

setInterval(loadApplicationInfo, 15000);
