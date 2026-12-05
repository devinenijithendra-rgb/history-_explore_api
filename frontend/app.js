
(() => {
    const cfg = window.APP_CONFIG || {};

    const $ = (id) => document.getElementById(id);

    const status = (message) => {
        $("status").textContent = message;
    };

    const ready =
        cfg.SUPABASE_URL &&
        cfg.SUPABASE_ANON_KEY &&
        !cfg.SUPABASE_URL.startsWith("YOUR_") &&
        !cfg.SUPABASE_ANON_KEY.startsWith("YOUR_");

    const supabase = ready
        ? window.supabase.createClient(
            cfg.SUPABASE_URL,
            cfg.SUPABASE_ANON_KEY
        )
        : null;

    let currentUser = null;
    let events = [];

    const escapeHtml = (s = "") =>
        String(s).replace(/[&<>"']/g, c => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        }[c]));

    function showResult(item) {
        const timeline = Array.isArray(item.timeline)
            ? item.timeline : [];

        const people = Array.isArray(item.people)
            ? item.people : [];

        $("result").innerHTML = `
            <div class="event-years">
                ${escapeHtml(item.years || "AI overview")}
                · ${escapeHtml(item.region || "General")}
            </div>

            <h2>${escapeHtml(item.title || item.topic || "Historical topic")}</h2>

            <h3>What happened?</h3>
            <p>${escapeHtml(item.summary || item.explanation || "")}</p>

            <h3>Causes and background</h3>
            <p>${escapeHtml(item.causes || "Not supplied in this overview.")}</p>

            <h3>Timeline</h3>

            ${timeline.length
                ? `<ol>${timeline.map(t => `
                    <li>
                        <b>${escapeHtml(t.year || t[0] || "")}</b>
                        —
                        ${escapeHtml(t.description || t[1] || "")}
                    </li>
                `).join("")}</ol>`
                : "<p>No timeline supplied.</p>"
            }

            <h3>Key people</h3>
            <p>
                ${people.length
                    ? people.map(escapeHtml).join(" · ")
                    : "Not supplied."
                }
            </p>

            <h3>Impact</h3>
            <p>${escapeHtml(item.impact || item.significance || "Not supplied.")}</p>

            <div class="result-actions">
                <button id="saveTopicBtn">☆ Save topic</button>
                <button class="secondary" id="closeResultBtn">Close</button>
            </div>
        `;

        $("result").classList.remove("hidden");

        $("saveTopicBtn").addEventListener("click", () => {
            saveTopic(item);
        });

        $("closeResultBtn").addEventListener("click", () => {
            $("result").classList.add("hidden");
        });

        $("result").scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }

    async function loadEvents() {
        if (!supabase) {
            $("eventGrid").innerHTML =
                "<p class='muted'>Connect your new Supabase project in config.js to load events.</p>";
            return;
        }

        const { data, error } = await supabase
            .from("events")
            .select("*")
            .order("title");

        if (error) {
            status("Could not load events: " + error.message);
            return;
        }

        events = data || [];

        $("eventGrid").innerHTML = events.map(e => `
            <article class="event-card">
                <span class="event-years">
                    ${escapeHtml(e.years || "")}
                </span>

                <h3>${escapeHtml(e.title)}</h3>

                <p>${escapeHtml(e.summary || "")}</p>

                <button data-event="${escapeHtml(e.id)}">
                    Read story
                </button>
            </article>
        `).join("") ||
        "<p class='muted'>No events found.</p>";

        $("eventGrid")
            .querySelectorAll("[data-event]")
            .forEach(btn => {
                btn.addEventListener("click", () => {
                    const event = events.find(
                        e => String(e.id) === btn.dataset.event
                    );

                    if (event) showResult(event);
                });
            });
    }

    async function searchTopic() {
        const topic = $("topicInput").value.trim();

        if (!topic) {
            status("Enter a historical topic first.");
            return;
        }

        status("Searching the event library...");

        const found = events.find(e =>
            (e.title + " " + (e.summary || ""))
                .toLowerCase()
                .includes(topic.toLowerCase())
        );

        if (found) {
            showResult(found);
            status("Found in the historical event library.");
        } else {
            status("Asking AI for an overview...");

            try {
                const response = await fetch(
                    `${cfg.API_BASE_URL}/api/history/explain`,
                    {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({ topic })
                    }
                );

                const body = await response.json();

                if (!response.ok) {
                    throw new Error(body.error || "AI request failed");
                }

                showResult(body);

                status(
                    "AI overview generated. Verify important facts with reliable history sources."
                );

            } catch (err) {
                status(
                    "AI service unavailable: " + err.message
                );
            }
        }

        if (currentUser && supabase) {
            const { error } = await supabase
                .from("search_history")
                .insert({
                    user_id: currentUser.id,
                    query: topic
                });

            if (error) {
                console.warn(error.message);
            }
        }
    }

    async function saveTopic(item) {
        if (!currentUser) {
            status("Please sign in before saving topics.");
            location.hash = "#account";
            return;
        }

        const eventId = item.id &&
            events.some(e => String(e.id) === String(item.id))
            ? item.id : null;

        const { error } = await supabase
            .from("bookmarks")
            .upsert({
                user_id: currentUser.id,
                event_id: eventId,
                topic_title: item.title || item.topic,
                topic_data: item
            }, {
                onConflict: "user_id,topic_title"
            });

        if (error) {
            status("Could not save topic: " + error.message);
        } else {
            status("Topic saved.");
            loadSaved();
        }
    }

    async function loadSaved() {
        if (!currentUser || !supabase) {
            $("savedList").innerHTML =
                "<p class='muted'>Sign in to view saved topics.</p>";
            return;
        }

        const { data, error } = await supabase
            .from("bookmarks")
            .select("*")
            .eq("user_id", currentUser.id)
            .order("created_at", { ascending: false });

        if (error) {
            $("savedList").textContent =
                "Could not load saved topics: " + error.message;
            return;
        }

        $("savedList").innerHTML = (data || []).map(row => `
            <div class="saved-item">
                <strong>${escapeHtml(row.topic_title)}</strong>
                <button data-bookmark="${escapeHtml(row.id)}">
                    Remove
                </button>
            </div>
        `).join("") ||
        "<p class='muted'>No saved topics yet.</p>";

        $("savedList")
            .querySelectorAll("[data-bookmark]")
            .forEach(btn => {
                btn.addEventListener("click", async () => {
                    const { error } = await supabase
                        .from("bookmarks")
                        .delete()
                        .eq("id", btn.dataset.bookmark)
                        .eq("user_id", currentUser.id);

                    if (error) {
                        status(error.message);
                    } else {
                        loadSaved();
                    }
                });
            });
    }

    async function updateAuthUI() {
        $("userLabel").textContent =
            currentUser ? currentUser.email : "Not signed in";

        $("signOutBtn").classList.toggle(
            "hidden",
            !currentUser
        );

        await loadSaved();
    }

    $("exploreBtn").addEventListener("click", searchTopic);

    $("topicInput").addEventListener("keydown", e => {
        if (e.key === "Enter") searchTopic();
    });

    $("authForm").addEventListener("submit", async e => {
        e.preventDefault();

        if (!supabase) {
            alert("Add your new Supabase URL and anon key in config.js.");
            return;
        }

        const { data, error } = await supabase.auth
            .signInWithPassword({
                email: $("email").value,
                password: $("password").value
            });

        if (error) {
            alert(error.message);
        } else {
            currentUser = data.user;
            await updateAuthUI();
        }
    });

    $("signupBtn").addEventListener("click", async () => {
        if (!supabase) {
            alert("Add your Supabase URL and anon key in config.js.");
            return;
        }

        const { data, error } = await supabase.auth.signUp({
            email: $("email").value,
            password: $("password").value
        });

        if (error) {
            alert(error.message);
        } else {
            alert(
                data.session
                    ? "Account created and signed in."
                    : "Account created. Check your email to confirm, then sign in."
            );
        }
    });

    $("signOutBtn").addEventListener("click", async () => {
        if (supabase) {
            await supabase.auth.signOut();
        }

        currentUser = null;
        await updateAuthUI();
        status("Signed out.");
    });

    async function init() {
        if (!supabase) {
            status(
                "Setup required: create a Supabase project and add its URL and anon key in config.js."
            );
            await loadEvents();
            return;
        }

        const { data } = await supabase.auth.getSession();

        currentUser = data.session?.user || null;

        supabase.auth.onAuthStateChange((_event, session) => {
            currentUser = session?.user || null;
            updateAuthUI();
        });

        await updateAuthUI();
        await loadEvents();
    }

    init();
})();
