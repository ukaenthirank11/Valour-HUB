(function () {
  const DEMO_ACCOUNTS = {
    "aswinsai_valour-001": true,
    "manikandan_valour-002": true,
    "rifafathima_valour-003": true,
    "uk_valour-004": true
  };

  function normalize(value) {
    return String(value || "").trim().toLowerCase();
  }

  function getForm() {
    return document.querySelector("[data-login-panel]");
  }

  function getValues(form) {
    const username = form.querySelector("#loginUsername")?.value || "";
    const password = form.querySelector("#loginPassword")?.value || "";
    const remember = form.querySelector('[name="remember"]')?.checked ?? true;
    return { username, password, remember };
  }

  async function attemptLogin(form) {
    const { username, password, remember } = getValues(form);
    const normalized = normalize(username);
    if (!normalized || !password) throw new Error("Enter your employee ID and password.");

    const liveApi = window.ValourHubAuth;
    if (liveApi?.login) {
      return liveApi.login(username, password, remember);
    }

    if (!DEMO_ACCOUNTS[normalized] || password !== "1234") {
      throw new Error("Employee ID or password is incorrect.");
    }

    try {
      localStorage.setItem("valour_hub_user", normalized);
    } catch {}
    window.location.href = "./index.html";
  }

  function togglePassword(form) {
    const input = form.querySelector("#loginPassword");
    const button = form.querySelector('[data-action="toggle-password"]');
    if (!input || !button) return;
    input.type = input.type === "password" ? "text" : "password";
    const visible = input.type === "text";
    button.innerHTML = visible
      ? '<svg viewBox="0 0 24 24" focusable="false" aria-hidden="true"><path d="m3 3 18 18"/><path d="M10.6 6.2c.5-.1.9-.2 1.4-.2 6 0 9.5 6 9.5 6a16.8 16.8 0 0 1-3.2 3.8"/><path d="M6.2 6.2A16 16 0 0 0 2.5 12s3.5 6 9.5 6c1.2 0 2.3-.2 3.3-.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>'
      : '<svg viewBox="0 0 24 24" focusable="false" aria-hidden="true"><path d="M2.5 12S6 6.5 12 6.5 21.5 12 21.5 12 18 17.5 12 17.5 2.5 12 2.5 12Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="12" cy="12" r="2.8" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';
    button.setAttribute("aria-label", visible ? "Hide password" : "Show password");
    button.setAttribute("aria-pressed", visible ? "true" : "false");
  }

  document.addEventListener("submit", async event => {
    const form = event.target.closest?.("form[data-form=\"login\"]");
    if (!form) return;
    event.preventDefault();
    try {
      await attemptLogin(form);
    } catch (error) {
      window.alert(error.message || "Login could not be completed.");
    }
  }, true);

  document.addEventListener("click", async event => {
    const button = event.target.closest?.("[data-action]");
    if (!button) return;
    const form = button.closest?.("form[data-form=\"login\"]") || getForm();
    if (!form) return;
    if (button.dataset.action === "toggle-password") {
      event.preventDefault();
      togglePassword(form);
    }
    if (button.dataset.action === "login-submit") {
      event.preventDefault();
      try {
        await attemptLogin(form);
      } catch (error) {
        window.alert(error.message || "Login could not be completed.");
      }
    }
  }, true);
})();
