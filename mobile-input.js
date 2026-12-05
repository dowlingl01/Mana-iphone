/*
 * Experimental mobile text-entry bridge for the Mana WebAssembly client.
 * The native SDL text field remains responsible for editing and rendering.
 */
(() => {
    if (!window.matchMedia || !window.matchMedia("(pointer: coarse)").matches)
        return;

    const install = () => {
        if (window.manaMobileInput)
            return;

        const bar = document.createElement("div");
        bar.id = "mana-mobile-input";
        bar.style.cssText = [
            "position:fixed",
            "left:0",
            "right:0",
            "bottom:0",
            "z-index:2147483647",
            "display:none",
            "box-sizing:border-box",
            "padding:7px 10px calc(7px + env(safe-area-inset-bottom))",
            "background:rgba(24,24,28,.96)",
            "border-top:1px solid rgba(255,255,255,.25)",
            "font:14px -apple-system,BlinkMacSystemFont,sans-serif"
        ].join(";");

        const input = document.createElement("input");
        input.type = "text";
        input.autocomplete = "off";
        input.autocapitalize = "none";
        input.spellcheck = false;
        input.placeholder = "Tap here to type into the selected game field";
        input.setAttribute("aria-label", "Type into the selected game field");
        input.style.cssText = [
            "display:block",
            "box-sizing:border-box",
            "width:100%",
            "height:42px",
            "padding:0 12px",
            "border:1px solid #888",
            "border-radius:7px",
            "background:#fff",
            "color:#111",
            "font:16px -apple-system,BlinkMacSystemFont,sans-serif",
            "outline:none"
        ].join(";");

        bar.appendChild(input);
        document.body.appendChild(bar);

        const call = (name, value) => {
            const fn = window.Module && window.Module[name];
            if (typeof fn === "function")
                fn(value);
        };

        window.manaMobileInput = {
            show(password) {
                input.type = password ? "password" : "text";
                input.placeholder = password
                    ? "Tap here to enter the selected password"
                    : "Tap here to enter the selected text";
                bar.style.display = "block";
            },
            hide() {
                bar.style.display = "none";
                input.blur();
                input.value = "";
            }
        };

        input.addEventListener("input", event => {
            const inputType = event.inputType || "";
            if (inputType.startsWith("delete")) {
                call("_mana_web_text_backspace");
            } else {
                const text = event.data || input.value;
                for (const character of text)
                    call("_mana_web_text_input_codepoint", character.codePointAt(0));
            }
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
    else
        install();
})();
