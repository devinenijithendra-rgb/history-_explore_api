
// ==========================================
// HISTORYEXPLORER AI - SCRIPT.JS
// SUPABASE + AI BACKEND CONNECTION
// ==========================================


// ==========================================
// SUPABASE CONFIGURATION
// ==========================================

const SUPABASE_URL = window.APP_CONFIG?.SUPABASE_URL;
const SUPABASE_KEY = window.APP_CONFIG?.SUPABASE_ANON_KEY;
const API_URL = window.APP_CONFIG?.API_BASE_URL || "http://localhost:3000";

let supabaseClient = null;
let currentUser = null;


// ==========================================
// INITIALIZE SUPABASE
// ==========================================

if (SUPABASE_URL && SUPABASE_KEY && window.supabase) {
    supabaseClient = window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_KEY
    );

    console.log("Supabase connected successfully!");
} else {
    console.error("Supabase configuration missing!");
}


// ==========================================
// SHOW MESSAGE
// ==========================================

function showMessage(message, type = "info") {
    const messageBox = document.getElementById("message");

    if (!messageBox) {
        alert(message);
        return;
    }

    messageBox.textContent = message;
    messageBox.className = `message ${type}`;
    messageBox.style.display = "block";

    setTimeout(() => {
        messageBox.style.display = "none";
    }, 3000);
}


// ==========================================
// CHECK LOGIN
// ==========================================

async function checkLogin() {
    if (!supabaseClient) return;

    const { data, error } = await supabaseClient.auth.getUser();

    if (error) {
        console.error("Login check error:", error.message);
        return;
    }

    currentUser = data.user;

    console.log("Current user:", currentUser);
}


// ==========================================
// LOAD HISTORICAL EVENTS
// ==========================================

async function loadEvents() {
    const container = document.getElementById("eventsContainer");

    if (!container) return;

    if (!supabaseClient) {
        container.textContent = "Please configure Supabase first.";
        return;
    }

    container.innerHTML = "<p>Loading historical events...</p>";

    const { data, error } = await supabaseClient
        .from("events")
        .select("*")
        .order("year", { ascending: true });

    if (error) {
        console.error("Events error:", error.message);
        container.textContent = "Unable to load historical events.";
        return;
    }

    if (!data || data.length === 0) {
        container.innerHTML = "<p>No historical events found.</p>";
        return;
    }

    container.innerHTML = "";

    data.forEach(event => {
        const card = document.createElement("div");
        card.className = "event-card";

        const heading = document.createElement("h3");
        heading.textContent = event.title;

        const year = document.createElement("p");
        year.textContent = `Year: ${event.year ?? "Unknown"}`;

        const description = document.createElement("p");
        description.textContent = event.short_description || "";

        const exploreButton = document.createElement("button");
        exploreButton.textContent = "Explore More";

        exploreButton.addEventListener("click", () => {
            explainEvent(event.title);
        });

        const saveButton = document.createElement("button");
        saveButton.textContent = "Save Topic";

        saveButton.addEventListener("click", () => {
            saveBookmark(event.id);
        });

        card.append(
            heading,
            year,
            description,
            exploreButton,
            saveButton
        );

        container.appendChild(card);
    });
}


// ==========================================
// HELPER: DISPLAY AI CONTENT
// ==========================================

function formatAIContent(content) {
    if (content === null || content === undefined || content === "") {
        return "Not available";
    }

    if (Array.isArray(content)) {
        return content.map(item => {
            if (typeof item === "object" && item !== null) {
                return Object.entries(item)
                    .map(([key, value]) => `${key}: ${value}`)
                    .join(" | ");
            }

            return String(item);
        }).join("\n");
    }

    if (typeof content === "object") {
        return Object.entries(content)
            .map(([key, value]) => `${key}: ${value}`)
            .join("\n");
    }

    return String(content);
}


// ==========================================
// EXPLAIN HISTORICAL EVENT USING AI
// ==========================================

async function explainEvent(topic) {
    const output = document.getElementById("historyResult");

    if (!topic || !topic.trim()) {
        showMessage("Please enter a historical topic.", "error");
        return;
    }

    if (output) {
        output.textContent = "AI is preparing your historical explanation...";
    }

    try {
        const response = await fetch(`${API_URL}/api/history/explain`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ topic: topic.trim() })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "AI request failed");
        }

        if (output) {
            output.innerHTML = "";

            // Create a section safely using textContent
            const addSection = (heading, content) => {
                const section = document.createElement("div");
                section.className = "history-section";

                const h3 = document.createElement("h3");
                h3.textContent = heading;

                const p = document.createElement("p");
                p.textContent = formatAIContent(content);

                section.append(h3, p);
                output.appendChild(section);
            };

            // Event title
            const title = document.createElement("h2");
            title.textContent = result.title || topic;
            output.appendChild(title);

            // Main historical information
            addSection(
                "Summary",
                result.summary || result.explanation
            );

            addSection("Years", result.years);

            addSection("Region", result.region);

            addSection("Causes", result.causes);

            addSection("Impact", result.impact);

            addSection("Significance", result.significance);

            // Historical timeline
            if (Array.isArray(result.timeline)) {
                const timelineSection = document.createElement("div");
                timelineSection.className = "history-section";

                const heading = document.createElement("h3");
                heading.textContent = "Historical Timeline";

                const list = document.createElement("ul");

                result.timeline.forEach(item => {
                    const li = document.createElement("li");

                    if (typeof item === "object" && item !== null) {
                        li.textContent =
                            `${item.year || "Unknown"}: ${item.description || "No description available"}`;
                    } else {
                        li.textContent = String(item);
                    }

                    list.appendChild(li);
                });

                timelineSection.append(heading, list);
                output.appendChild(timelineSection);
            }

            // Important people
            addSection("Important People", result.people);
        }

        // Save search history for logged-in users
        await saveSearchHistory(topic.trim());

    } catch (error) {
        console.error("AI error:", error);

        if (output) {
            output.textContent =
                "Unable to get explanation: " + error.message;
        }

        showMessage("Unable to generate historical explanation.", "error");
    }
}


// ==========================================
// SEARCH HISTORICAL TOPICS
// ==========================================

async function searchHistory() {
    const searchInput = document.getElementById("historySearch");

    if (!searchInput) return;

    const topic = searchInput.value.trim();

    if (!topic) {
        showMessage("Please enter a historical topic.", "error");
        return;
    }

    await explainEvent(topic);
}


// ==========================================
// SAVE SEARCH HISTORY
// ==========================================

async function saveSearchHistory(topic) {
    if (!supabaseClient || !currentUser) return;

    const { error } = await supabaseClient
        .from("search_history")
        .insert({
            user_id: currentUser.id,
            search_query: topic
        });

    if (error) {
        console.error("Search history error:", error.message);
    }
}


// ==========================================
// USER REGISTRATION
// ==========================================

async function signUp() {
    if (!supabaseClient) {
        showMessage("Please configure Supabase first.", "error");
        return;
    }

    const email = document.getElementById("signupEmail")?.value.trim();
    const password = document.getElementById("signupPassword")?.value;

    if (!email || !password) {
        showMessage("Enter email and password.", "error");
        return;
    }

    if (password.length < 6) {
        showMessage("Password must contain at least 6 characters.", "error");
        return;
    }

    const { data, error } = await supabaseClient.auth.signUp({
        email: email,
        password: password
    });

    if (error) {
        showMessage(error.message, "error");
    } else {
        currentUser = data.user;

        showMessage(
            "Registration successful! Check your email if confirmation is enabled.",
            "success"
        );
    }
}


// ==========================================
// USER LOGIN
// ==========================================

async function login() {
    if (!supabaseClient) {
        showMessage("Please configure Supabase first.", "error");
        return;
    }

    const email = document.getElementById("loginEmail")?.value.trim();
    const password = document.getElementById("loginPassword")?.value;

    if (!email || !password) {
        showMessage("Enter email and password.", "error");
        return;
    }

    const { data, error } = await supabaseClient.auth.signInWithPassword({
        email: email,
        password: password
    });

    if (error) {
        showMessage(error.message, "error");
    } else {
        currentUser = data.user;

        showMessage("Login successful!", "success");

        await loadEvents();
        await loadBookmarks();
    }
}


// ==========================================
// USER LOGOUT
// ==========================================

async function logout() {
    if (!supabaseClient) return;

    const { error } = await supabaseClient.auth.signOut();

    if (error) {
        showMessage(error.message, "error");
    } else {
        currentUser = null;

        showMessage("Logged out successfully!", "success");

        const bookmarksContainer =
            document.getElementById("bookmarksContainer");

        if (bookmarksContainer) {
            bookmarksContainer.textContent =
                "Please login to view saved topics.";
        }
    }
}


// ==========================================
// SAVE BOOKMARK
// ==========================================

async function saveBookmark(eventId) {
    if (!supabaseClient || !currentUser) {
        showMessage("Please login to save topics.", "error");
        return;
    }

    const { error } = await supabaseClient
        .from("bookmarks")
        .insert({
            user_id: currentUser.id,
            event_id: eventId
        });

    if (error) {
        if (error.code === "23505") {
            showMessage("This topic is already saved.", "info");
        } else {
            showMessage(error.message, "error");
        }
    } else {
        showMessage("Historical topic saved successfully!", "success");
        await loadBookmarks();
    }
}


// ==========================================
// LOAD SAVED BOOKMARKS
// ==========================================

async function loadBookmarks() {
    const container = document.getElementById("bookmarksContainer");

    if (!container) return;

    if (!supabaseClient || !currentUser) {
        container.textContent = "Please login to view saved topics.";
        return;
    }

    container.innerHTML = "<p>Loading saved topics...</p>";

    const { data, error } = await supabaseClient
        .from("bookmarks")
        .select("event_id, events(*)")
        .eq("user_id", currentUser.id);

    if (error) {
        console.error("Bookmark error:", error.message);
        container.textContent = "Unable to load saved topics.";
        return;
    }

    container.innerHTML = "";

    if (!data || data.length === 0) {
        container.textContent = "No saved topics yet.";
        return;
    }

    data.forEach(item => {
        const event = item.events;

        if (!event) return;

        const card = document.createElement("div");
        card.className = "event-card";

        const title = document.createElement("h3");
        title.textContent = event.title;

        const year = document.createElement("p");
        year.textContent = `Year: ${event.year ?? "Unknown"}`;

        const exploreButton = document.createElement("button");
        exploreButton.textContent = "Explore More";

        exploreButton.addEventListener("click", () => {
            explainEvent(event.title);
        });

        card.append(title, year, exploreButton);

        container.appendChild(card);
    });
}


// ==========================================
// INITIALIZE WEBSITE
// ==========================================

document.addEventListener("DOMContentLoaded", async () => {
    console.log("HistoryExplorer AI started.");

    await checkLogin();

    await loadEvents();

    // Search button
    document.getElementById("searchBtn")
        ?.addEventListener("click", searchHistory);

    // Search using Enter key
    document.getElementById("historySearch")
        ?.addEventListener("keydown", event => {
            if (event.key === "Enter") {
                searchHistory();
            }
        });

    // Registration button
    document.getElementById("signupButton")
        ?.addEventListener("click", signUp);

    // Login button
    document.getElementById("loginButton")
        ?.addEventListener("click", login);

    // Logout button
    document.getElementById("logoutButton")
        ?.addEventListener("click", logout);

    // Saved topics button
    document.getElementById("bookmarksButton")
        ?.addEventListener("click", loadBookmarks);

    // Load bookmarks if user is already logged in
    if (currentUser) {
        await loadBookmarks();
    }
});
