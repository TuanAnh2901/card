// External helpers: clipboard copy, keyboard activation for non-native
// role="button" controls (e.g. music <i> icons), and lazy image loading.
function copyToClipboard() {
	var textElement = document.getElementById("textToCopy");
	if (!textElement) return;

	var text = textElement.innerText;
	var feedback = function (state) {
		var label = state === "ok" ? "Copied!" : "Copy failed";
		textElement.classList.toggle("clicked", state === "ok");
		textElement.setAttribute("aria-label", label);
		setTimeout(function () {
			if (!textElement.isConnected) return;
			textElement.classList.remove("clicked");
			textElement.setAttribute("aria-label", "Click to copy!");
		}, 2000);
	};

	var fallback = function () {
		try {
			var textArea = document.createElement("textarea");
			textArea.value = text;
			textArea.setAttribute("readonly", "");
			textArea.style.position = "fixed";
			textArea.style.opacity = "0";
			textArea.style.pointerEvents = "none";
			document.body.appendChild(textArea);
			textArea.select();
			var ok = document.execCommand("copy");
			document.body.removeChild(textArea);
			feedback(ok ? "ok" : "err");
		} catch (e) {
			feedback("err");
		}
	};

	if (navigator.clipboard && window.isSecureContext) {
		navigator.clipboard.writeText(text).then(
			function () { feedback("ok"); },
			function () { fallback(); }
		);
	} else {
		fallback();
	}
}

// Expose globally for any callers expecting window.copyToClipboard.
window.copyToClipboard = copyToClipboard;

function bindSub() {
	// 1) Bind copy-to-clipboard once to the native #textToCopy button.
	//    Native <button> elements already handle Enter/Space activation,
	//    so only a single click listener is required.
	var copyBtn = document.getElementById("textToCopy");
	if (copyBtn && !copyBtn.__copyBound) {
		copyBtn.__copyBound = true;
		copyBtn.addEventListener("click", copyToClipboard);
	}

	// 2) Keyboard activation for non-native [role="button"] controls
	//    (e.g. music <i> icons). Native buttons/inputs are skipped because
	//    the browser already dispatches click for Enter/Space on them.
	//    Dispatching a single click keeps existing click listeners intact.
	var buttons = document.querySelectorAll('[role="button"]');
	buttons.forEach(function (el) {
		if (el.__kbBound) return;
		var tag = el.tagName;
		if (tag === "BUTTON" || tag === "INPUT" || tag === "SELECT" || tag === "A") return;
		el.__kbBound = true;
		el.addEventListener("keydown", function (e) {
			if (e.key === "Enter" || e.key === " ") {
				e.preventDefault();
				el.click();
			}
		});
	});
}

if (document.readyState === "loading") {
	document.addEventListener("DOMContentLoaded", bindSub);
} else {
	bindSub();
}

var images = document.getElementsByTagName("img");
for (var i = 0; i < images.length; i++) {
	images[i].setAttribute("loading", "lazy");
}
