const state = {
  token: localStorage.getItem("vibematch_token") || "",
  user: null,
  currentCandidate: null,
  matches: [],
  mutuals: [],
  profileStatus: null,
  currentTab: "discoverTab",
  searchType: "artists", // 'artists' or 'tracks'
};

const els = {
  // Status elements
  apiStatus: document.querySelector("#apiStatus"),
  apiStatusDot: document.querySelector("#apiStatusDot"),
  
  // Auth Screen elements
  authScreen: document.querySelector("#authScreen"),
  appDashboard: document.querySelector("#appDashboard"),
  tabBtnLogin: document.querySelector("#tabBtnLogin"),
  tabBtnRegister: document.querySelector("#tabBtnRegister"),
  loginForm: document.querySelector("#loginForm"),
  registerForm: document.querySelector("#registerForm"),
  emailInput: document.querySelector("#emailInput"),
  passwordInput: document.querySelector("#passwordInput"),
  registerNameInput: document.querySelector("#registerNameInput"),
  registerEmailInput: document.querySelector("#registerEmailInput"),
  registerPasswordInput: document.querySelector("#registerPasswordInput"),
  registerBioInput: document.querySelector("#registerBioInput"),
  registerCityInput: document.querySelector("#registerCityInput"),
  loginButton: document.querySelector("#loginButton"),
  registerButton: document.querySelector("#registerButton"),
  sessionMessage: document.querySelector("#sessionMessage"),
  
  // Profile HUD elements
  welcomeTitle: document.querySelector("#welcomeTitle"),
  userLocation: document.querySelector("#userLocation"),
  userAvatar: document.querySelector("#userAvatar"),
  logoutButton: document.querySelector("#logoutButton"),
  profileCompleteBadge: document.querySelector("#profileCompleteBadge"),
  
  // Navigation
  navTabs: document.querySelectorAll(".nav-tab"),
  
  // Discover Tab elements
  incompleteTasteWarning: document.querySelector("#incompleteTasteWarning"),
  candidateCard: document.querySelector("#candidateCard"),
  candidateScore: document.querySelector("#candidateScore"),
  scoreRing: document.querySelector("#scoreRing"),
  candidateCounts: document.querySelector("#candidateCounts"),
  candidateName: document.querySelector("#candidateName"),
  candidateCity: document.querySelector("#candidateCity"),
  candidateReason: document.querySelector("#candidateReason"),
  sharedSignals: document.querySelector("#sharedSignals"),
  passButton: document.querySelector("#passButton"),
  likeButton: document.querySelector("#likeButton"),
  superLikeButton: document.querySelector("#superLikeButton"),
  matchCount: document.querySelector("#matchCount"),
  matchList: document.querySelector("#matchList"),
  mutualCount: document.querySelector("#mutualCount"),
  mutualList: document.querySelector("#mutualList"),
  
  // Vinyl Record Elements
  vinylRecord: document.querySelector("#vinylRecord"),
  vinylLabel: document.querySelector("#vinylLabel"),
  waveStack: document.querySelector("#waveStack"),
  
  // Music Taste Tab elements
  tasteCompletenessPct: document.querySelector("#tasteCompletenessPct"),
  tasteProgressFill: document.querySelector("#tasteProgressFill"),
  artistStatus: document.querySelector("#artistStatus"),
  artistMeter: document.querySelector("#artistMeter"),
  addedArtistsList: document.querySelector("#addedArtistsList"),
  trackStatus: document.querySelector("#trackStatus"),
  trackMeter: document.querySelector("#trackMeter"),
  addedTracksList: document.querySelector("#addedTracksList"),
  
  // Search panel elements
  searchTabBtnArtists: document.querySelector("#searchTabBtnArtists"),
  searchTabBtnTracks: document.querySelector("#searchTabBtnTracks"),
  artistSearchBlock: document.querySelector("#artistSearchBlock"),
  trackSearchBlock: document.querySelector("#trackSearchBlock"),
  artistSearchInput: document.querySelector("#artistSearchInput"),
  artistSearchButton: document.querySelector("#artistSearchButton"),
  artistSearchResults: document.querySelector("#artistSearchResults"),
  trackSearchInput: document.querySelector("#trackSearchInput"),
  trackSearchButton: document.querySelector("#trackSearchButton"),
  trackSearchResults: document.querySelector("#trackSearchResults"),
  
  // Insights elements
  insightTotalSwipes: document.querySelector("#insightTotalSwipes"),
  insightLikes: document.querySelector("#insightLikes"),
  insightPasses: document.querySelector("#insightPasses"),
  insightSuperLikes: document.querySelector("#insightSuperLikes"),
  insightLikesReceived: document.querySelector("#insightLikesReceived"),
  insightMutuals: document.querySelector("#insightMutuals"),
  insightSelectivityPct: document.querySelector("#insightSelectivityPct"),
  insightSelectivityFill: document.querySelector("#insightSelectivityFill"),
  behaviorVectorGraph: document.querySelector("#behaviorVectorGraph"),
  musicVectorGraph: document.querySelector("#musicVectorGraph"),
  
  // Toast Alert
  toastAlert: document.querySelector("#toastAlert"),
};

// --- HELPER FUNCTIONS ---

function authHeaders() {
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${state.token}`,
  };
}

async function request(path, options = {}) {
  const response = await fetch(path, options);
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(typeof data.detail === "string" ? data.detail : "Request failed");
  }

  return data;
}

function showToast(message, type = "success") {
  els.toastAlert.textContent = message;
  els.toastAlert.className = `toast-alert show ${type}`;
  setTimeout(() => {
    els.toastAlert.classList.remove("show");
  }, 3200);
}

function setSessionMessage(message, tone = "neutral") {
  els.sessionMessage.textContent = message;
  els.sessionMessage.style.color =
    tone === "error" ? "var(--error)" : tone === "success" ? "var(--success)" : "var(--muted)";
}

// Generate a random gradient for the vinyl label center to represent different musical vibes
function randomizeVinylLabel(similarity = 0.5) {
  const angle = Math.floor(similarity * 360);
  const colors = [
    ["#f26a8d", "#ff8c69"],
    ["#7df0ad", "#46b3e6"],
    ["#8c52ff", "#f26a8d"],
    ["#ffcf76", "#ff7f59"],
  ];
  const choice = colors[Math.floor(similarity * colors.length) % colors.length];
  els.vinylLabel.style.background = `linear-gradient(${angle}deg, ${choice[0]}, ${choice[1]})`;
}

// Update the circular SVG ring for candidate score
function updateScoreRing(percent) {
  if (isNaN(percent) || percent === null) {
    els.scoreRing.style.strokeDashoffset = 150.79;
    return;
  }
  const radius = 24;
  const circumference = 2 * Math.PI * radius; // ~150.79
  const offset = circumference - (percent / 100) * circumference;
  els.scoreRing.style.strokeDashoffset = offset;
}

// --- STATE ACTIONS ---

async function checkHealth() {
  try {
    await request("/health");
    els.apiStatus.textContent = "online";
    els.apiStatusDot.className = "pulse-dot online";
  } catch {
    els.apiStatus.textContent = "offline";
    els.apiStatusDot.className = "pulse-dot";
  }
}

async function restoreSession() {
  if (!state.token) {
    showLoggedOut();
    return;
  }

  try {
    const user = await request("/auth/me", {
      headers: authHeaders(),
    });
    state.user = user;
    showLoggedIn();
    await checkHealth();
  } catch (err) {
    state.token = "";
    localStorage.removeItem("vibematch_token");
    showLoggedOut();
  }
}

function showLoggedIn() {
  els.authScreen.classList.add("hidden");
  els.appDashboard.classList.remove("hidden");
  
  if (state.user) {
    els.welcomeTitle.textContent = `${state.user.name}'s music match desk`;
    els.userLocation.textContent = state.user.location_city || "Everywhere";
    
    // Create initials avatar
    const initials = state.user.name
      .split(" ")
      .map((n) => n[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();
    els.userAvatar.textContent = initials;
  }
  
  refreshDashboard();
}

function showLoggedOut() {
  els.authScreen.classList.remove("hidden");
  els.appDashboard.classList.add("hidden");
  state.user = null;
  state.token = "";
  localStorage.removeItem("vibematch_token");
}

async function refreshDashboard() {
  if (!state.user) return;
  await Promise.all([
    refreshProfileStatus(),
    refreshDiscoverTab(),
    refreshTasteTab(),
    refreshInsightsTab(),
  ]);
}

// --- DISCOVER FLOW ---

async function refreshDiscoverTab() {
  const userId = state.user.id;
  
  try {
    // 1. Get profile complete status
    const status = await request(`/user/${encodeURIComponent(userId)}/music-profile-status`);
    state.profileStatus = status;
    
    // Show/hide status dot next to tabs
    els.profileCompleteBadge.className = status.music_profile_complete ? "badge-dot hidden" : "badge-dot";

    if (!status.music_profile_complete) {
      // Incomplete warning
      els.incompleteTasteWarning.classList.remove("hidden");
      els.candidateCard.classList.add("hidden");
      els.vinylRecord.classList.remove("playing");
      updateSwipeButtons(false);
      return;
    } else {
      els.incompleteTasteWarning.classList.add("hidden");
      els.candidateCard.classList.remove("hidden");
    }

    // 2. Fetch match queue, mutual matches, and next candidate
    const [matches, nextCandidate, mutuals] = await Promise.all([
      request(`/match/${encodeURIComponent(userId)}?limit=8&exclude_swiped=true`),
      request(`/swipe/next/${encodeURIComponent(userId)}`, { headers: authHeaders() }).catch(() => null),
      request(`/swipe/mutual/${encodeURIComponent(userId)}`, { headers: authHeaders() }),
    ]);

    state.matches = matches.matches ?? [];
    state.mutuals = mutuals.matches ?? [];
    
    // Render
    renderMatchesList();
    renderMutualsList();
    renderCandidate(nextCandidate ?? state.matches[0] ?? null);
  } catch (err) {
    console.error(err);
  }
}

function renderCandidate(candidate) {
  state.currentCandidate = candidate;

  if (!candidate) {
    els.candidateScore.textContent = "--%";
    updateScoreRing(null);
    els.candidateCounts.textContent = "queue empty";
    els.candidateName.textContent = "No more matches";
    els.candidateCity.textContent = "";
    els.candidateReason.textContent = "You have swiped through all available candidates in your area. Add more songs or check back later!";
    els.sharedSignals.innerHTML = "";
    els.vinylRecord.classList.remove("playing");
    updateSwipeButtons(false);
    return;
  }

  const scorePct = Math.round(candidate.similarity * 100);
  els.candidateScore.textContent = `${scorePct}%`;
  updateScoreRing(scorePct);
  
  els.candidateCounts.textContent = `${candidate.artist_count} artists / ${candidate.track_count} songs`;
  els.candidateName.textContent = candidate.name;
  els.candidateCity.textContent = "Music Matcher"; // Default placeholder if city is empty
  
  // Try loading actual candidate profile if user_id is provided
  fetchCandidateProfile(candidate.user_id);
  
  els.candidateReason.textContent = candidate.match_reason;

  const chips = [...(candidate.shared_tracks ?? []), ...(candidate.shared_artists ?? [])].slice(0, 6);
  els.sharedSignals.innerHTML = chips.length
    ? chips.map((chip) => `<span class="chip">${chip}</span>`).join("")
    : `<span class="chip">music vector overlap</span>`;

  // Start spinning vinyl & audio bars
  els.vinylRecord.classList.add("playing");
  randomizeVinylLabel(candidate.similarity);
  updateSwipeButtons(true);
}

async function fetchCandidateProfile(candidateId) {
  try {
    const profile = await request(`/user/${encodeURIComponent(candidateId)}`);
    if (profile && profile.location_city) {
      els.candidateCity.textContent = profile.location_city;
    }
  } catch (e) {
    // Silently fall back to default
  }
}

function updateSwipeButtons(enabled) {
  els.passButton.disabled = !enabled;
  els.likeButton.disabled = !enabled;
  els.superLikeButton.disabled = !enabled;
}

async function swipe(action) {
  if (!state.currentCandidate) return;

  const candidateName = state.currentCandidate.name;
  const targetId = state.currentCandidate.user_id;

  // Add swipe CSS animations
  const animationClass = action === "like" ? "swipe-right" : action === "super_like" ? "swipe-up" : "swipe-left";
  els.candidateCard.classList.add(animationClass);

  updateSwipeButtons(false);

  // Wait for card transition to finish before fetching
  setTimeout(async () => {
    try {
      const response = await request("/swipe/", {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({
          swiped_user_id: targetId,
          action,
        }),
      });

      if (response.is_mutual) {
        showToast(`🎉 It's a mutual connection with ${candidateName}!`, "success");
      } else {
        showToast(`${action.replace("_", " ")} saved for ${candidateName}.`);
      }
      
      // Reset card position
      els.candidateCard.classList.remove(animationClass);
      
      // Reload discover layout
      await refreshDiscoverTab();
    } catch (error) {
      showToast(error.message, "error");
      els.candidateCard.classList.remove(animationClass);
      updateSwipeButtons(true);
    }
  }, 400);
}

function renderMatchesList() {
  els.matchCount.textContent = String(state.matches.length);
  
  if (!state.matches.length) {
    els.matchList.innerHTML = `<p class="empty-status">No compatible match candidates found.</p>`;
    return;
  }

  els.matchList.innerHTML = state.matches
    .map(
      (m) => `
      <div class="queue-item" data-queue-id="${m.user_id}">
        <div class="queue-item-meta">
          <strong>${m.name}</strong>
          <span>${m.match_reason}</span>
        </div>
        <span class="queue-item-score">${Math.round(m.similarity * 100)}%</span>
      </div>
    `
    )
    .join("");

  // Setup click handler to view candidate details
  document.querySelectorAll("[data-queue-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const selected = state.matches.find((m) => m.user_id === btn.dataset.queueId);
      if (selected) {
        renderCandidate(selected);
        showToast(`Loaded ${selected.name}'s profile preview.`);
      }
    });
  });
}

function renderMutualsList() {
  els.mutualCount.textContent = String(state.mutuals.length);

  if (!state.mutuals.length) {
    els.mutualList.innerHTML = `<p class="empty-status">Mutual connections will appear here when both like each other.</p>`;
    return;
  }

  els.mutualList.innerHTML = state.mutuals
    .map(
      (m) => `
      <div class="mutual-item">
        <div class="mutual-heart">❤️</div>
        <div class="mutual-item-content">
          <strong>${m.name}</strong>
          <span>${m.bio || "You both swiped like on each other! Connect and talk music."}</span>
        </div>
      </div>
    `
    )
    .join("");
}

// --- MUSIC TASTE SETUP FLOW ---

async function refreshProfileStatus() {
  if (!state.user) return;
  try {
    const status = await request(`/user/${encodeURIComponent(state.user.id)}/music-profile-status`);
    state.profileStatus = status;
    
    // Update meters
    const artistCount = status.artist_count ?? 0;
    const trackCount = status.track_count ?? 0;
    const artistMax = status.artist_rules?.max ?? 5;
    const trackMax = status.track_rules?.max ?? 7;

    els.artistStatus.textContent = `Artists: ${artistCount}/${artistMax}`;
    els.trackStatus.textContent = `Songs: ${trackCount}/${trackMax}`;
    els.artistMeter.style.width = `${Math.min(100, (artistCount / artistMax) * 100)}%`;
    els.trackMeter.style.width = `${Math.min(100, (trackCount / trackMax) * 100)}%`;

    // Overall progress calculate
    const totalMax = artistMax + trackMax;
    const totalCurrent = artistCount + trackCount;
    const overallPct = Math.round((totalCurrent / totalMax) * 100);
    els.tasteCompletenessPct.textContent = `${overallPct}%`;
    els.tasteProgressFill.style.width = `${overallPct}%`;
  } catch (e) {
    console.error("Could not fetch status:", e);
  }
}

async function refreshTasteTab() {
  if (!state.user) return;
  const userId = state.user.id;

  try {
    // Fetch user artists and tracks from server
    const [artistsData, tracksData] = await Promise.all([
      request(`/user/${encodeURIComponent(userId)}/artists`),
      request(`/user/${encodeURIComponent(userId)}/tracks`),
    ]);

    // Render Added Artists
    const artists = artistsData.artists || [];
    if (!artists.length) {
      els.addedArtistsList.innerHTML = `<p class="empty-status-small">No artists selected yet. Use search to add at least 3.</p>`;
    } else {
      els.addedArtistsList.innerHTML = artists
        .map(
          (a) => `
        <div class="music-tag-chip artist-tag">
          <span title="${a.name}">${a.name}</span>
          <button class="tag-delete-btn" data-delete-artist-id="${a.mb_id}" title="Remove artist">×</button>
        </div>
      `
        )
        .join("");

      // Bind deletes
      document.querySelectorAll("[data-delete-artist-id]").forEach((btn) => {
        btn.addEventListener("click", () => deleteArtist(btn.dataset.deleteArtistId));
      });
    }

    // Render Added Tracks
    const tracks = tracksData.tracks || [];
    if (!tracks.length) {
      els.addedTracksList.innerHTML = `<p class="empty-status-small">No songs selected yet. Use search to add at least 4.</p>`;
    } else {
      els.addedTracksList.innerHTML = tracks
        .map(
          (t) => `
        <div class="music-tag-chip track-tag">
          <span title="${t.title} by ${t.artist_name}">${t.title}</span>
          <button class="tag-delete-btn" data-delete-track-id="${t.mb_id}" title="Remove track">×</button>
        </div>
      `
        )
        .join("");

      // Bind deletes
      document.querySelectorAll("[data-delete-track-id]").forEach((btn) => {
        btn.addEventListener("click", () => deleteTrack(btn.dataset.deleteTrackId));
      });
    }
  } catch (err) {
    console.error("Could not fetch user artists/tracks:", err);
  }
}

async function deleteArtist(mbId) {
  try {
    const res = await request(`/user/${encodeURIComponent(state.user.id)}/artists/${encodeURIComponent(mbId)}`, {
      method: "DELETE",
      headers: authHeaders(),
    });
    showToast(res.message || "Artist removed.");
    await refreshProfileStatus();
    await refreshTasteTab();
    await refreshDiscoverTab();
  } catch (err) {
    showToast(err.message, "error");
  }
}

async function deleteTrack(mbId) {
  try {
    const res = await request(`/user/${encodeURIComponent(state.user.id)}/tracks/${encodeURIComponent(mbId)}`, {
      method: "DELETE",
      headers: authHeaders(),
    });
    showToast(res.message || "Song removed.");
    await refreshProfileStatus();
    await refreshTasteTab();
    await refreshDiscoverTab();
  } catch (err) {
    showToast(err.message, "error");
  }
}

// --- SEARCH MUSIC DATABASE ---

async function searchArtists() {
  const query = els.artistSearchInput.value.trim();
  if (query.length < 2) {
    showToast("Please enter at least 2 characters", "error");
    return;
  }

  els.artistSearchResults.innerHTML = `<p class="search-tip">Searching MusicBrainz database...</p>`;

  try {
    const res = await request(`/search?name=${encodeURIComponent(query)}`);
    const artists = res.artists || [];
    
    if (!artists.length) {
      els.artistSearchResults.innerHTML = `<p class="search-tip">No artist matches found.</p>`;
      return;
    }

    els.artistSearchResults.innerHTML = artists
      .map((a) => {
        const tags = a.tags ? a.tags.slice(0, 3).map((t) => `<span class="mini-tag">${t}</span>`).join("") : "";
        const typeStr = a.type ? `(${a.type})` : "";
        return `
          <div class="result-card">
            <div class="result-meta">
              <strong>${a.name} ${typeStr}</strong>
              <span>${a.country || "Int"} — ${a.disambiguation || "Artist"}</span>
              <div class="result-tags-row">${tags}</div>
            </div>
            <button class="add-result-btn" data-add-artist='${JSON.stringify({ mb_id: a.mb_id, name: a.name, country: a.country || null, tags: a.tags || [], artist_type: a.type || null }).replace(/'/g, "&apos;")}'>Add</button>
          </div>
        `;
      })
      .join("");

    // Bind Add buttons
    document.querySelectorAll("[data-add-artist]").forEach((btn) => {
      btn.addEventListener("click", () => addArtist(JSON.parse(btn.getAttribute("data-add-artist"))));
    });
  } catch (err) {
    els.artistSearchResults.innerHTML = `<p class="search-tip" style="color:var(--error)">Search failed: ${err.message}</p>`;
  }
}

async function addArtist(artistObj) {
  try {
    const res = await request(`/user/${encodeURIComponent(state.user.id)}/add_artist`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify(artistObj),
    });
    showToast("Artist added to profile.");
    await refreshProfileStatus();
    await refreshTasteTab();
    await refreshDiscoverTab();
  } catch (err) {
    showToast(err.message, "error");
  }
}

async function searchTracks() {
  const query = els.trackSearchInput.value.trim();
  if (query.length < 2) {
    showToast("Please enter at least 2 characters", "error");
    return;
  }

  els.trackSearchResults.innerHTML = `<p class="search-tip">Searching MusicBrainz database...</p>`;

  try {
    const res = await request(`/tracks/search?title=${encodeURIComponent(query)}&user_id=${encodeURIComponent(state.user.id)}`);
    const tracks = res.tracks || [];

    if (!tracks.length) {
      els.trackSearchResults.innerHTML = `<p class="search-tip">No track matches found.</p>`;
      return;
    }

    els.trackSearchResults.innerHTML = tracks
      .map((t) => {
        const lenMin = t.length_ms ? `${Math.floor(t.length_ms / 60000)}:${String(Math.floor((t.length_ms % 60000) / 1000)).padStart(2, "0")}` : "unknown";
        return `
          <div class="result-card">
            <div class="result-meta">
              <strong>${t.title}</strong>
              <span>by ${t.artist_name} (${lenMin})</span>
            </div>
            <button class="add-result-btn" data-add-track='${JSON.stringify({ mb_id: t.mb_id, artist_mb_id: t.artist_mb_id, artist_name: t.artist_name, title: t.title, release_title: t.release_title || null, length_ms: t.length_ms || null }).replace(/'/g, "&apos;")}'>Add</button>
          </div>
        `;
      })
      .join("");

    // Bind Add buttons
    document.querySelectorAll("[data-add-track]").forEach((btn) => {
      btn.addEventListener("click", () => addTrack(JSON.parse(btn.getAttribute("data-add-track"))));
    });
  } catch (err) {
    els.trackSearchResults.innerHTML = `<p class="search-tip" style="color:var(--error)">Search failed: ${err.message}</p>`;
  }
}

async function addTrack(trackObj) {
  try {
    const res = await request(`/user/${encodeURIComponent(state.user.id)}/add_track`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify(trackObj),
    });
    showToast("Song added to profile.");
    await refreshProfileStatus();
    await refreshTasteTab();
    await refreshDiscoverTab();
  } catch (err) {
    showToast(err.message, "error");
  }
}

// --- VIBE INSIGHTS ---

async function refreshInsightsTab() {
  if (!state.user) return;
  const userId = state.user.id;

  try {
    // 1. Fetch behavioral stats
    const summary = await request(`/user/${encodeURIComponent(userId)}/behavior-summary`, {
      headers: authHeaders(),
    });

    els.insightTotalSwipes.textContent = summary.total_swipes;
    els.insightLikes.textContent = summary.like_count;
    els.insightPasses.textContent = summary.pass_count;
    els.insightSuperLikes.textContent = summary.super_like_count;
    els.insightLikesReceived.textContent = summary.received_like_count;
    els.insightMutuals.textContent = summary.mutual_match_count;

    const selectPct = Math.round(summary.selectivity_score * 100);
    els.insightSelectivityPct.textContent = `${selectPct}%`;
    els.insightSelectivityFill.style.width = `${selectPct}%`;

    // 2. Fetch behavior vector
    const bVector = await request(`/user/${encodeURIComponent(userId)}/behavior-vector`, {
      headers: authHeaders(),
    });

    renderBehaviorVectorGraph(bVector);

    // 3. Fetch primary music vector representation
    const mVector = await request(`/user/${encodeURIComponent(userId)}/vector`).catch(() => null);
    renderMusicVectorGraph(mVector);
  } catch (e) {
    console.error("Could not load insights:", e);
  }
}

function renderBehaviorVectorGraph(bVector) {
  if (!bVector || !bVector.vector) {
    els.behaviorVectorGraph.innerHTML = `<p class="empty-status">No behavior stats recorded yet.</p>`;
    return;
  }

  const features = bVector.feature_names || [];
  const vec = bVector.vector || [];

  els.behaviorVectorGraph.innerHTML = vec
    .map((val, idx) => {
      const label = features[idx] ? features[idx].replace(/_/g, " ") : `dim ${idx}`;
      const height = Math.max(5, Math.round(val * 100));
      return `
      <div class="vector-bar-wrapper">
        <div class="vector-bar" style="height: ${height}%">
          <span class="vector-bar-value">${val}</span>
        </div>
        <span class="vector-bar-label" title="${label}">${label}</span>
      </div>
    `;
    })
    .join("");
}

function renderMusicVectorGraph(mVector) {
  if (!mVector || !mVector.has_vector || !mVector.vector_preview) {
    els.musicVectorGraph.innerHTML = `<p class="empty-status">Complete your music profile (3 artists, 4 songs) to generate taste vectors.</p>`;
    return;
  }

  const vec = mVector.vector_preview || [];

  els.musicVectorGraph.innerHTML = vec
    .map((val, idx) => {
      // Vectors contain values centered around 0, let's map them to 0-100% scale
      // Normalized height: scale [-1.0, 1.0] to [10%, 100%]
      const valScaled = (val + 1) / 2;
      const height = Math.max(8, Math.round(valScaled * 100));
      return `
      <div class="vector-bar-wrapper">
        <div class="vector-bar" style="height: ${height}%; background: linear-gradient(180deg, var(--mint), var(--blue))">
          <span class="vector-bar-value">${val.toFixed(2)}</span>
        </div>
        <span class="vector-bar-label">Dim ${idx + 1}</span>
      </div>
    `;
    })
    .join("");
}

// --- AUTH & SETUP EVENT LISTENERS ---

async function login() {
  try {
    els.loginButton.disabled = true;
    setSessionMessage("Connecting profile...");

    const session = await request("/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: els.emailInput.value.trim().toLowerCase(),
        password: els.passwordInput.value,
      }),
    });

    state.token = session.access_token;
    state.user = session.user;
    localStorage.setItem("vibematch_token", session.access_token);
    
    showToast("Welcome back to VibeMatch!");
    showLoggedIn();
  } catch (error) {
    setSessionMessage(error.message, "error");
  } finally {
    els.loginButton.disabled = false;
  }
}

async function register() {
  try {
    els.registerButton.disabled = true;
    setSessionMessage("Creating account...");

    const session = await request("/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: els.registerNameInput.value.trim(),
        email: els.registerEmailInput.value.trim().toLowerCase(),
        password: els.registerPasswordInput.value,
        bio: els.registerBioInput.value.trim(),
        location_city: els.registerCityInput.value.trim(),
      }),
    });

    state.token = session.access_token;
    state.user = session.user;
    localStorage.setItem("vibematch_token", session.access_token);

    showToast("Welcome! Profile registered successfully.");
    showLoggedIn();
  } catch (error) {
    setSessionMessage(error.message, "error");
  } finally {
    els.registerButton.disabled = false;
  }
}

function handleTabNavigation(e) {
  const targetId = e.currentTarget.dataset.target;
  
  // Update Nav visual active
  els.navTabs.forEach((tab) => tab.classList.remove("active"));
  e.currentTarget.classList.add("active");
  
  // Update Tab Panel visibility
  document.querySelectorAll(".tab-content").forEach((panel) => panel.classList.remove("active"));
  document.getElementById(targetId).classList.add("active");
  
  state.currentTab = targetId;

  // Refresh target tab specifically
  if (targetId === "discoverTab") {
    refreshDiscoverTab();
  } else if (targetId === "musicTasteTab") {
    refreshTasteTab();
  } else if (targetId === "insightsTab") {
    refreshInsightsTab();
  }
}

// --- INIT APP ---

function init() {
  // Bind tab switching for Auth Card
  els.tabBtnLogin.addEventListener("click", () => {
    els.tabBtnLogin.classList.add("active");
    els.tabBtnRegister.classList.remove("active");
    els.loginForm.classList.add("active");
    els.registerForm.classList.remove("active");
    setSessionMessage("");
  });
  
  els.tabBtnRegister.addEventListener("click", () => {
    els.tabBtnRegister.classList.add("active");
    els.tabBtnLogin.classList.remove("active");
    els.registerForm.classList.add("active");
    els.loginForm.classList.remove("active");
    setSessionMessage("");
  });

  // Bind Auth Actions
  els.loginForm.addEventListener("submit", login);
  els.registerForm.addEventListener("submit", register);
  els.logoutButton.addEventListener("click", showLoggedOut);

  // Bind Swiper Buttons
  els.passButton.addEventListener("click", () => swipe("pass"));
  els.likeButton.addEventListener("click", () => swipe("like"));
  els.superLikeButton.addEventListener("click", () => swipe("super_like"));

  // Bind Navigation Tabs
  els.navTabs.forEach((tab) => {
    tab.addEventListener("click", handleTabNavigation);
  });

  // Bind Search Database Form
  els.searchTabBtnArtists.addEventListener("click", () => {
    els.searchTabBtnArtists.classList.add("active");
    els.searchTabBtnTracks.classList.remove("active");
    els.artistSearchBlock.classList.add("active");
    els.trackSearchBlock.classList.remove("active");
  });

  els.searchTabBtnTracks.addEventListener("click", () => {
    els.searchTabBtnTracks.classList.add("active");
    els.searchTabBtnArtists.classList.remove("active");
    els.trackSearchBlock.classList.add("active");
    els.artistSearchBlock.classList.remove("active");
  });

  els.artistSearchButton.addEventListener("click", searchArtists);
  els.artistSearchInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") searchArtists();
  });

  els.trackSearchButton.addEventListener("click", searchTracks);
  els.trackSearchInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") searchTracks();
  });

  // Bind warnings button "Go to Setup"
  document.querySelectorAll(".go-setup-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const setupTab = document.querySelector('[data-target="musicTasteTab"]');
      if (setupTab) setupTab.click();
    });
  });

  // Attempt to restore token
  restoreSession();
  
  // Verify server is alive
  checkHealth();
}

document.addEventListener("DOMContentLoaded", init);
if (document.readyState === "interactive" || document.readyState === "complete") {
  init();
}
