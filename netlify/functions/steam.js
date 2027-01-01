// Netlify Function: proxies Steam Web API without exposing STEAM_API_KEY in client JS.
// Required Netlify Environment Variables:
//   STEAM_API_KEY  -> from https://steamcommunity.com/dev/apikey
//   STEAM_ID       -> your 17-digit SteamID64 (e.g. 76561198000000000)

const HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "public, max-age=60, s-maxage=60",
};

const PERSONA_STATES = {
  0: "Offline",
  1: "Online",
  2: "Busy",
  3: "Away",
  4: "Snooze",
  5: "Looking to trade",
  6: "Looking to play",
};

function appHeaderUrl(appid) {
  return `https://cdn.cloudflare.steamstatic.com/steam/apps/${appid}/header.jpg`;
}

exports.handler = async function () {
  const apiKey = process.env.STEAM_API_KEY;
  const steamId = process.env.STEAM_ID;

  if (!apiKey || !steamId) {
    return {
      statusCode: 200,
      headers: { ...HEADERS, "Cache-Control": "no-store" },
      body: JSON.stringify({
        configured: false,
        message:
          "Set STEAM_API_KEY and STEAM_ID in Netlify environment variables to enable live Steam status.",
      }),
    };
  }

  try {
    const summaryUrl =
      `https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v2/` +
      `?key=${encodeURIComponent(apiKey)}&steamids=${encodeURIComponent(steamId)}`;
    const recentUrl =
      `https://api.steampowered.com/IPlayerService/GetRecentlyPlayedGames/v1/` +
      `?key=${encodeURIComponent(apiKey)}&steamid=${encodeURIComponent(steamId)}&count=6`;

    const [summaryRes, recentRes] = await Promise.all([
      fetch(summaryUrl),
      fetch(recentUrl),
    ]);

    if (!summaryRes.ok) {
      throw new Error(`Steam summary HTTP ${summaryRes.status}`);
    }

    const summaryJson = await summaryRes.json();
    const player =
      summaryJson &&
      summaryJson.response &&
      summaryJson.response.players &&
      summaryJson.response.players[0];

    if (!player) {
      return {
        statusCode: 404,
        headers: { ...HEADERS, "Cache-Control": "no-store" },
        body: JSON.stringify({ error: "Steam profile not found." }),
      };
    }

    let recentGames = [];
    if (recentRes.ok) {
      const recentJson = await recentRes.json();
      const rawGames =
        (recentJson && recentJson.response && recentJson.response.games) || [];
      recentGames = rawGames.map((g) => ({
        appid: g.appid,
        name: g.name,
        hours2Weeks: Math.round(((g.playtime_2weeks || 0) / 60) * 10) / 10,
        hoursTotal: Math.round(((g.playtime_forever || 0) / 60) * 10) / 10,
        header: appHeaderUrl(g.appid),
      }));
    }

    const nowPlaying = player.gameid
      ? {
          appid: Number(player.gameid),
          name: player.gameextrainfo || "In-Game",
          header: appHeaderUrl(player.gameid),
        }
      : null;

    return {
      statusCode: 200,
      headers: HEADERS,
      body: JSON.stringify({
        configured: true,
        updatedAt: new Date().toISOString(),
        profile: {
          name: player.personaname,
          avatar: player.avatarfull || player.avatarmedium || player.avatar,
          url: player.profileurl,
          state: nowPlaying
            ? "In-Game"
            : PERSONA_STATES[player.personastate] || "Offline",
          stateCode: player.personastate || 0,
        },
        nowPlaying,
        recentGames,
      }),
    };
  } catch (err) {
    return {
      statusCode: 502,
      headers: { ...HEADERS, "Cache-Control": "no-store" },
      body: JSON.stringify({
        configured: true,
        error: "Unable to reach Steam right now.",
      }),
    };
  }
};
