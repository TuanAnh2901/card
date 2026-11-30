const userID = "486880147987759135";
const elements = {
	statusBox: document.querySelector(".status"),
	statusImage: document.getElementById("status-image"),
	displayName: document.querySelector(".display-name"),
	username: document.querySelector(".username"),
	customStatus: document.querySelector(".custom-status"),
	customStatusText: document.querySelector(".custom-status-text"),
	customStatusEmoji: document.getElementById("custom-status-emoji"),
};
function startWebSocket() {
	const ws = new WebSocket("wss://api.lanyard.rest/socket");
	ws.onopen = () => {
		ws.send(JSON.stringify({ op: 2, d: { subscribe_to_id: userID } }));
	};
	ws.onmessage = (event) => {
		const { t, d } = JSON.parse(event.data);
		if (t === "INIT_STATE" || t === "PRESENCE_UPDATE") {
			const presence = t === "INIT_STATE" ? d?.[userID] : d;
			if (presence) updateStatus(presence);
		}
	};
	ws.onerror = (error) => {
		console.error("Lỗi WebSocket:", error);
		ws.close();
	};
	ws.onclose = () => {
		console.log("WebSocket đóng, thử kết nối lại...");
		setTimeout(startWebSocket, 1000);
	};
}
function getCustomStatusActivity(activities) {
	if (!Array.isArray(activities)) return null;
	// Discord custom status is activity type 4 (CUSTOM). Prefer it when
	// present; fall back to the first activity for older payloads.
	var custom = activities.find(function (a) {
		return a && a.type === 4;
	});
	return custom || activities[0] || null;
}
function updateStatus(lanyardData) {
	const { discord_status, activities, discord_user } = lanyardData;
	elements.displayName.textContent = discord_user.display_name;
	elements.username.textContent = discord_user.username;
	let imagePath;
	let label;
	switch (discord_status) {
		case "online":
			imagePath = "./public/status/online.svg";
			label = "Online";
			break;
		case "idle":
			imagePath = "./public/status/idle.svg";
			label = "Idle / AFK";
			break;
		case "dnd":
			imagePath = "./public/status/dnd.svg";
			label = "Do Not Disturb";
			break;
		case "offline":
			imagePath = "./public/status/offline.svg";
			label = "Offline";
			break;
		default:
			imagePath = "./public/status/offline.svg";
			label = "Unknown";
			break;
	}
	const isStreaming = Array.isArray(activities) && activities.some(
		(activity) =>
			activity &&
			activity.type === 1 &&
			typeof activity.url === "string" &&
			(activity.url.includes("twitch.tv") ||
				activity.url.includes("youtube.com"))
	);
	if (isStreaming) {
		imagePath = "./public/status/streaming.svg";
		label = "Streaming";
	}
	elements.statusImage.src = imagePath;
	elements.statusBox.setAttribute("aria-label", label);
	const hasCustomStatusDOM =
		elements.customStatus &&
		elements.customStatusText &&
		elements.customStatusEmoji;
	if (hasCustomStatusDOM) {
		const customActivity = getCustomStatusActivity(activities);
		const state = customActivity?.state;
		const emoji = customActivity?.emoji;
		elements.customStatusText.textContent = state || "Not doing anything!";
		if (emoji?.id) {
			elements.customStatusEmoji.src = `https://cdn.discordapp.com/emojis/${emoji.id}?format=webp&size=24&quality=lossless`;
			elements.customStatusEmoji.style.display = "";
		} else if (emoji?.name) {
			elements.customStatusEmoji.src = "./public/icons/poppy.png";
			elements.customStatusEmoji.style.display = "";
		} else {
			elements.customStatusEmoji.style.display = "none";
		}
		if (!state && !emoji) {
			elements.customStatus.style.display = "none";
		} else {
			elements.customStatus.style.display = "flex";
		}
	}
}
startWebSocket();
