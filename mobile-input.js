/*
 * Experimental mobile text-entry and touch-control bridge for the Mana WebAssembly client.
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

        // iPhone directional pad: each direction is a real SDL key press/release.
        const pad = document.createElement("div");
        pad.id = "mana-touch-pad";
        pad.style.cssText = "position:fixed;left:14px;bottom:calc(18px + env(safe-area-inset-bottom));z-index:2147483000;width:156px;height:156px;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);gap:4px;touch-action:none;user-select:none;-webkit-user-select:none;";
        const directions = [
            ["", ""], ["↑", "up"], ["", ""],
            ["←", "left"], ["", ""], ["→", "right"],
            ["", ""], ["↓", "down"], ["", ""]
        ];
        const held = new Set();
        const keyCodes = { up: 0, down: 1, left: 2, right: 3 };

        const releaseAll = () => {
            for (const dir of held) call("_mana_web_move_key", keyCodes[dir], 0);
            held.clear();
        };
        window.addEventListener("blur", releaseAll);
        document.addEventListener("visibilitychange", () => {
            if (document.hidden) releaseAll();
        });

        directions.forEach(([symbol, direction]) => {
            const button = document.createElement("button");
            button.type = "button";
            button.textContent = symbol;
            button.setAttribute("aria-label", direction || " ");
            button.style.cssText = "border:1px solid rgba(255,255,255,.5);border-radius:13px;background:rgba(25,30,38,.72);color:white;font: bold 30px -apple-system,sans-serif;touch-action:none;padding:0;box-shadow:0 2px 5px #0006;";
            if (direction) {
                const down = event => {
                    event.preventDefault();
                    if (!held.has(direction)) {
                        held.add(direction);
                        call("_mana_web_move_key", keyCodes[direction], 1);
                    }
                    try { button.setPointerCapture(event.pointerId); } catch (_) {}
                };
                const up = event => {
                    event.preventDefault();
                    if (held.has(direction)) {
                        held.delete(direction);
                        call("_mana_web_move_key", keyCodes[direction], 0);
                    }
                };
                button.addEventListener("pointerdown", down);
                button.addEventListener("pointerup", up);
                button.addEventListener("pointercancel", up);
                button.addEventListener("lostpointercapture", up);
            } else {
                button.style.visibility = "hidden";
                button.disabled = true;
            }
            pad.appendChild(button);
        });
        document.body.appendChild(pad);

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

        window.manaMobileInput = {
            show(password) {
                input.type = password ? "password" : "text";
                input.placeholder = password ? "Tap here to enter the selected password" : "Tap here to enter the selected text";
                bar.style.display = "block";
            },
            hide() {
                bar.style.display = "none";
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
