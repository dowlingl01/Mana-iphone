/*
 * Mobile text-entry bridge and touchscreen controls for the Mana WebAssembly client.
 */
(() => {
    if (!window.matchMedia || !window.matchMedia("(pointer: coarse)").matches)
        return;

    const install = () => {
        if (window.manaMobileInput) return;

        const call = (name, ...args) => {
            const fn = window.Module && window.Module[name];
            if (typeof fn === "function") fn(...args);
        };

        // Mobile text-entry bridge (kept compatible with the working login fix).
        const bar = document.createElement("div");
        bar.id = "mana-mobile-input";
        bar.style.cssText = "position:fixed;left:0;right:0;bottom:0;z-index:2147483647;display:none;box-sizing:border-box;padding:7px 10px calc(7px + env(safe-area-inset-bottom));background:rgba(24,24,28,.96);border-top:1px solid rgba(255,255,255,.25);font:14px -apple-system,BlinkMacSystemFont,sans-serif;";
        const input = document.createElement("input");
        input.type = "text";
        input.autocomplete = "off";
        input.autocapitalize = "none";
        input.spellcheck = false;
        input.placeholder = "Tap here to type into the selected game field";
        input.setAttribute("aria-label", "Type into the selected game field");
        input.style.cssText = "display:block;box-sizing:border-box;width:100%;height:42px;padding:0 12px;border:1px solid #888;border-radius:7px;background:#fff;color:#111;font:16px -apple-system,BlinkMacSystemFont,sans-serif;outline:none;";
        bar.appendChild(input);
        document.body.appendChild(bar);

        // Send keyboard events through the browser event path used by SDL.
        const heldKeys = new Map();
        const keyTarget = document;
        const keyDown = (key) => {
            const code = key.length === 1 ? key.toUpperCase().charCodeAt(0) :
                ({ ArrowUp: 38, ArrowDown: 40, ArrowLeft: 37, ArrowRight: 39 }[key] || 0);
            if (heldKeys.has(key)) return;
            heldKeys.set(key, code);
            keyTarget.dispatchEvent(new KeyboardEvent("keydown", {
                key, code: key.length === 1 ? "Digit" + key : key,
                keyCode: code, which: code, bubbles: true, cancelable: true
            }));
        };
        const keyUp = (key) => {
            if (!heldKeys.has(key)) return;
            const code = heldKeys.get(key);
            heldKeys.delete(key);
            keyTarget.dispatchEvent(new KeyboardEvent("keyup", {
                key, code: key.length === 1 ? "Digit" + key : key,
                keyCode: code, which: code, bubbles: true, cancelable: true
            }));
        };

        // Touch controls: D-pad on the left, four temporary action keys on the right.
        const controls = document.createElement("div");
        controls.id = "mana-touch-controls";
        controls.innerHTML = `
          <div class="mana-pad" aria-label="Movement controls">
            <button class="mana-dir up" data-key="ArrowUp" aria-label="Move up">▲</button>
            <button class="mana-dir left" data-key="ArrowLeft" aria-label="Move left">◀</button>
            <button class="mana-dir right" data-key="ArrowRight" aria-label="Move right">▶</button>
            <button class="mana-dir down" data-key="ArrowDown" aria-label="Move down">▼</button>
            <div class="mana-pad-centre"></div>
          </div>
          <div class="mana-actions" aria-label="Action buttons">
            <button data-key="1" aria-label="Action 1">1</button>
            <button data-key="2" aria-label="Action 2">2</button>
            <button data-key="3" aria-label="Action 3">3</button>
            <button data-key="4" aria-label="Action 4">4</button>
          </div>`;
        const style = document.createElement("style");
        style.textContent = `
          #mana-touch-controls{position:fixed;left:0;right:0;bottom:calc(12px + env(safe-area-inset-bottom));z-index:2147483000;display:flex;align-items:flex-end;justify-content:space-between;padding:0 18px;box-sizing:border-box;pointer-events:none;user-select:none;-webkit-user-select:none;touch-action:none}
          #mana-touch-controls button{appearance:none;-webkit-appearance:none;border:1px solid rgba(255,255,255,.48);background:rgba(25,29,36,.66);color:#fff;text-shadow:0 1px 3px #000;box-shadow:0 2px 8px rgba(0,0,0,.35);font:600 23px -apple-system,BlinkMacSystemFont,sans-serif;display:flex;align-items:center;justify-content:center;padding:0;pointer-events:auto;touch-action:none;-webkit-tap-highlight-color:transparent}
          #mana-touch-controls button:active,#mana-touch-controls button.mana-pressed{background:rgba(95,145,210,.82);transform:scale(.96)}
          .mana-pad{position:relative;width:150px;height:150px;pointer-events:none}
          .mana-pad .mana-dir{position:absolute;width:48px;height:48px;border-radius:12px}
          .mana-pad .up{left:51px;top:0}.mana-pad .down{left:51px;bottom:0}.mana-pad .left{left:0;top:51px}.mana-pad .right{right:0;top:51px}
          .mana-pad-centre{position:absolute;left:54px;top:54px;width:42px;height:42px;border-radius:50%;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.2);pointer-events:none}
          .mana-actions{display:grid;grid-template-columns:repeat(2,54px);gap:10px;pointer-events:none}
          .mana-actions button{width:54px;height:54px;border-radius:50%;font-size:20px}
          body.mana-mobile-typing #mana-touch-controls{display:none}
          @media(min-width:700px){#mana-touch-controls{display:none}}
        `;
        document.head.appendChild(style);
        document.body.appendChild(controls);

        const releaseAll = () => {
            for (const key of [...heldKeys.keys()]) keyUp(key);
            controls.querySelectorAll(".mana-pressed").forEach(el => el.classList.remove("mana-pressed"));
        };
        controls.querySelectorAll("button[data-key]").forEach(button => {
            const key = button.dataset.key;
            const press = event => {
                event.preventDefault();
                if (button.dataset.pointerId !== undefined) return;
                button.dataset.pointerId = String(event.pointerId);
                button.classList.add("mana-pressed");
                try { button.setPointerCapture(event.pointerId); } catch (_) {}
                keyDown(key);
            };
            const release = event => {
                if (button.dataset.pointerId === undefined) return;
                if (event && String(event.pointerId) !== button.dataset.pointerId) return;
                delete button.dataset.pointerId;
                button.classList.remove("mana-pressed");
                keyUp(key);
            };
            button.addEventListener("pointerdown", press);
            button.addEventListener("pointerup", release);
            button.addEventListener("pointercancel", release);
            button.addEventListener("lostpointercapture", release);
            button.addEventListener("contextmenu", event => event.preventDefault());
        });
        window.addEventListener("blur", releaseAll);
        document.addEventListener("visibilitychange", () => { if (document.hidden) releaseAll(); });

        window.manaMobileInput = {
            show(password) {
                input.type = password ? "password" : "text";
                input.placeholder = password ? "Tap here to enter the selected password" : "Tap here to enter the selected text";
                document.body.classList.add("mana-mobile-typing");
                bar.style.display = "block";
            },
            hide() {
                bar.style.display = "none";
                document.body.classList.remove("mana-mobile-typing");
                input.blur();
                input.value = "";
            }
        };
        input.addEventListener("input", event => {
            if ((event.inputType || "").startsWith("delete")) call("_mana_web_text_backspace");
            else for (const ch of (event.data || input.value)) call("_mana_web_text_input_codepoint", ch.codePointAt(0));
            input.value = "";
        });
        input.addEventListener("keydown", event => {
            if (event.key === "Enter") {
                event.preventDefault();
                call("_mana_web_text_enter");
                input.value = "";
            }
        });
    };

    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", install, { once: true });
    else install();
})();
