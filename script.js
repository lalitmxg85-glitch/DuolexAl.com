const form = document.querySelector("#chat-form");
const input = document.querySelector("#prompt");
const sendButton = document.querySelector("#send");
const welcome = document.querySelector("#welcome");
const messages = document.querySelector("#messages");
const conversation = document.querySelector("#conversation");
const sidebar = document.querySelector("#sidebar");
const scrim = document.querySelector("#scrim");
const toast = document.querySelector("#toast");
let toastTimer;

const authBackdrop = document.querySelector("#auth-backdrop");
const authClose = document.querySelector("#auth-close");
const googleSignInButton = document.querySelector("#google-sign-in");
const googleGsiButton = document.querySelector("#google-gsi-button");
const profile = document.querySelector("#profile");
const profileAvatar = profile.querySelector(".avatar");
const profileName = profile.querySelector(".profile-copy strong");
const profileAccount = profile.querySelector(".profile-copy small");
const googleClientId = window.GOOGLE_CLIENT_ID || document.querySelector('meta[name="google-signin-client-id"]')?.content.trim();
let googleSignInReady = false;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("visible"), 2300);
}

function openAuthDialog() {
  authBackdrop.hidden = false;
  authClose.focus();
}

function closeAuthDialog() {
  authBackdrop.hidden = true;
  profile.focus();
}

function parseGoogleCredential(credential) {
  const payload = credential.split(".")[1];
  if (!payload) return null;
  try {
    const bytes = atob(payload);
    let encoded = "";
    for (const character of bytes) {
      encoded += `%${character.charCodeAt(0).toString(16).padStart(2, "0")}`;
    }
    return JSON.parse(decodeURIComponent(encoded));
  } catch {
    return null;
  }
}

function updateSignedInProfile(user, silent = false) {
  profileName.textContent = user.name || "Google account";
  profileAccount.textContent = user.email || "Signed in";
  profileAvatar.textContent = "";
  if (user.picture) {
    profileAvatar.style.backgroundImage = `url("${user.picture}")`;
    profileAvatar.style.backgroundSize = "cover";
    profileAvatar.style.backgroundPosition = "center";
  } else {
    profileAvatar.textContent = (user.name || "G").charAt(0).toUpperCase();
    profileAvatar.style.backgroundImage = "";
  }
  const welcomeName = document.querySelector(".welcome h1 span");
  if (welcomeName) welcomeName.textContent = (user.name || "there").split(" ")[0];
  localStorage.setItem("duolex-google-user", JSON.stringify(user));
  if (!silent) {
    closeAuthDialog();
    showToast(`Signed in as ${user.name || user.email || "Google account"}`);
  }
}

function restoreSignedInProfile() {
  try {
    const user = JSON.parse(localStorage.getItem("duolex-google-user"));
    if (user) updateSignedInProfile(user, true);
  } catch {
    localStorage.removeItem("duolex-google-user");
  }
}

function setupGoogleSignIn() {
  if (!googleClientId) {
    googleSignInButton.disabled = false;
    return;
  }
  if (!window.google?.accounts?.id) {
    setTimeout(setupGoogleSignIn, 200);
    return;
  }
  googleGsiButton.hidden = false;
  google.accounts.id.initialize({
    client_id: googleClientId,
    callback: (response) => {
      const user = parseGoogleCredential(response.credential);
      if (!user) {
        showToast("Google sign-in could not be completed");
        return;
      }
      updateSignedInProfile(user);
    },
  });
  google.accounts.id.renderButton(googleGsiButton, {
    type: "standard",
    theme: "outline",
    size: "large",
    text: "continue_with",
    shape: "rectangular",
  });
  googleSignInReady = true;
}

function closeSidebar() {
  sidebar.classList.remove("is-open");
  scrim.classList.remove("visible");
}

function answerFor(prompt) {
  const topic = prompt.toLowerCase();
  if (/weekend|trip|escape/.test(topic)) {
    return ["A lovely weekend away doesn't need a complicated plan. Start with one place that feels different from your everyday, then leave some space to wander.", ["Pick a nearby spot you can reach without a long travel day.", "Choose one anchor activity, like a scenic walk or cozy café.", "Keep the rest flexible—sometimes the best find is unplanned."], "Tell me your starting city and what scenery you like, and I can make this more specific."];
  }
  if (/lunch|food|recipe|vegetarian/.test(topic)) {
    return ["Here are a few low-effort ideas that are easy to make your own:", ["A bright grain bowl with crunchy vegetables, herbs, and lemon dressing.", "Crispy chickpea wraps with greens and a quick yogurt sauce.", "Tomato toast with white beans, olive oil, and black pepper."], "Share what you have in the fridge and I can suggest something using those ingredients."];
  }
  if (/morning|day|idea|creative/.test(topic)) {
    return ["Try giving the first few minutes of your day a little room to breathe:", ["Write down one thing you’re curious about, without judging the idea.", "Take a short walk and notice three details you might usually miss.", "Pick one small task that would make today feel like a win."], "A gentle start can be more useful than a perfect routine. Want ideas tailored to your morning?"];
  }
  return ["That’s an interesting question. A good way to get started is to break it into a few manageable parts:", ["Clarify what you most want to understand or accomplish.", "Gather a little context and consider a couple of different approaches.", "Try one small next step, then adjust based on what you learn."], "Share a bit more about what you have in mind, and I can help you work through it."];
}

function addAssistantMessage(prompt) {
  const article = document.createElement("article");
  article.className = "message assistant";
  const heading = document.createElement("div");
  heading.className = "assistant-heading";
  heading.innerHTML = '<span class="assistant-orb"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M10 7h10c7.4 0 12 5.1 12 13s-4.6 13-12 13H10V7Zm6 6v14h4c3.7 0 6-2.6 6-7s-2.3-7-6-7h-4Z" fill="#263859" fill-rule="evenodd" /><ellipse cx="20" cy="20" rx="17.5" ry="6.4" transform="rotate(-35 20 20)" fill="none" stroke="#52b7dc" stroke-width="2.4" /><circle cx="32.7" cy="9.2" r="2.1" fill="#b9a839" /></svg></span><span>Duolex AI</span>';
  const typing = document.createElement("div");
  typing.className = "typing";
  typing.setAttribute("aria-label", "Duolex AI is thinking");
  typing.innerHTML = "<span></span><span></span><span></span>";
  article.append(heading, typing);
  messages.append(article);
  conversation.scrollTo({ top: conversation.scrollHeight, behavior: "smooth" });

  setTimeout(() => {
    const [introText, points, outroText] = answerFor(prompt);
    const answer = document.createElement("div");
    answer.className = "assistant-answer";
    const intro = document.createElement("p");
    intro.textContent = introText;
    const list = document.createElement("ul");
    list.className = "answer-list";
    points.forEach((text) => {
      const item = document.createElement("li");
      item.textContent = text;
      list.append(item);
    });
    const outro = document.createElement("p");
    outro.textContent = outroText;
    answer.append(intro, list, outro);

    const actions = document.createElement("div");
    actions.className = "message-actions";
    actions.innerHTML = `
      <button type="button" aria-label="Copy response" title="Copy response"><svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></svg></button>
      <button type="button" aria-label="Like response" title="Helpful"><svg viewBox="0 0 24 24"><path d="M7 10v10H4V10h3Zm0 0 5-7c1.5 0 2.5 1 2 3l-1 4h5a2 2 0 0 1 2 2l-1 6a2 2 0 0 1-2 2H7" /></svg></button>`;
    actions.children[0].addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(`${introText}\n${points.map((point) => `• ${point}`).join("\n")}\n${outroText}`);
        showToast("Response copied");
      } catch {
        showToast("Copy isn't available in this browser");
      }
    });
    actions.children[1].addEventListener("click", (event) => event.currentTarget.classList.toggle("liked"));
    typing.replaceWith(answer, actions);
    conversation.scrollTo({ top: conversation.scrollHeight, behavior: "smooth" });
  }, 750);
}

function sendMessage(text) {
  const message = text.trim();
  if (!message) return;
  welcome.hidden = true;
  const article = document.createElement("article");
  article.className = "message user";
  const bubble = document.createElement("div");
  bubble.className = "user-bubble";
  bubble.textContent = message;
  article.append(bubble);
  messages.append(article);
  addAssistantMessage(message);
  input.value = "";
  input.style.height = "auto";
  sendButton.disabled = true;
  conversation.scrollTo({ top: conversation.scrollHeight, behavior: "smooth" });
}

input.addEventListener("input", () => {
  input.style.height = "auto";
  input.style.height = `${Math.min(input.scrollHeight, 150)}px`;
  sendButton.disabled = input.value.trim().length === 0;
});
form.addEventListener("submit", (event) => {
  event.preventDefault();
  sendMessage(input.value);
});
input.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    form.requestSubmit();
  }
});
document.querySelectorAll(".suggestion").forEach((card) => card.addEventListener("click", () => sendMessage(card.dataset.prompt)));
document.querySelector("#brand-home").addEventListener("click", () => document.querySelector("#new-chat").click());
document.querySelector("#new-chat").addEventListener("click", () => {
  messages.replaceChildren();
  welcome.hidden = false;
  input.value = "";
  input.style.height = "auto";
  sendButton.disabled = true;
  chatSearch.value = "";
  document.querySelectorAll(".recent-item").forEach((item) => { item.hidden = false; });
  document.querySelector("#empty-search").hidden = true;
  sidebar.classList.remove("search-open");
  closeSidebar();
  input.focus();
});
document.querySelector("#open-sidebar").addEventListener("click", () => {
  sidebar.classList.add("is-open");
  scrim.classList.add("visible");
});
document.querySelector("#close-sidebar").addEventListener("click", closeSidebar);
scrim.addEventListener("click", closeSidebar);
document.querySelector("#share").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(location.href);
    showToast("Link copied to clipboard");
  } catch {
    showToast("Sharing isn't available in this browser");
  }
});
document.querySelector("#model-picker").addEventListener("click", () => showToast("Duolex 2.0 is ready to help"));
document.querySelector("#tools").addEventListener("click", () => showToast("More tools are coming soon"));
document.querySelector("#attach").addEventListener("click", () => showToast("Attachments are coming soon"));
document.querySelector("#voice").addEventListener("click", () => showToast("Voice input is coming soon"));
profile.addEventListener("click", openAuthDialog);
authClose.addEventListener("click", closeAuthDialog);
authBackdrop.addEventListener("click", (event) => {
  if (event.target === authBackdrop) closeAuthDialog();
});
googleSignInButton.addEventListener("click", () => {
  if (!googleClientId) {
    showToast("Add your Google OAuth client ID to enable sign-in");
    return;
  }
  if (!googleSignInReady) {
    showToast("Google sign-in is loading...");
    setupGoogleSignIn();
    return;
  }
  const googleButton = googleGsiButton.querySelector('[role="button"]');
  if (googleButton) {
    googleButton.click();
  } else {
    google.accounts.id.prompt();
  }
});
document.querySelector("#settings").addEventListener("click", () => showToast("Settings are coming soon"));
document.querySelector("#options").addEventListener("click", () => showToast("More options are coming soon"));
document.querySelector("#new-notebook").addEventListener("click", () => showToast("Notebooks are coming soon"));
document.querySelectorAll(".nav-item[data-action]").forEach((item) => item.addEventListener("click", () => showToast(`${item.dataset.action} is coming soon`)));
document.querySelector("#filter-chats").addEventListener("click", () => {
  sidebar.classList.add("search-open");
  chatSearch.focus();
});
document.querySelectorAll(".recent-item").forEach((item) => item.addEventListener("click", () => {
  document.querySelectorAll(".recent-item").forEach((chat) => chat.classList.remove("selected"));
  item.classList.add("selected");
  showToast("Chat history preview");
  closeSidebar();
}));
document.querySelector("#search-toggle").addEventListener("click", () => {
  sidebar.classList.add("search-open");
  chatSearch.focus();
});
document.querySelector("#clear-search").addEventListener("click", () => {
  chatSearch.value = "";
  chatSearch.dispatchEvent(new Event("input"));
  sidebar.classList.remove("search-open");
});
document.querySelector("#collapse-sidebar").addEventListener("click", () => {
  const collapsed = sidebar.classList.toggle("is-collapsed");
  document.querySelector("#collapse-sidebar").setAttribute("aria-label", collapsed ? "Expand sidebar" : "Collapse sidebar");
});
const chatSearch = document.querySelector("#chat-search");
chatSearch.addEventListener("input", () => {
  const query = chatSearch.value.trim().toLowerCase();
  let visibleChats = 0;
  document.querySelectorAll(".recent-item").forEach((item) => {
    const matches = item.textContent.toLowerCase().includes(query);
    item.hidden = !matches;
    if (matches) visibleChats += 1;
  });
  document.querySelector("#empty-search").hidden = visibleChats > 0;
});
document.addEventListener("keydown", (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    document.querySelector("#new-chat").click();
  }
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "f") {
    event.preventDefault();
    sidebar.classList.add("search-open");
    chatSearch.focus();
  }
  if (event.key === "Escape") {
    closeSidebar();
    if (!authBackdrop.hidden) closeAuthDialog();
  }
});

restoreSignedInProfile();
setupGoogleSignIn();
