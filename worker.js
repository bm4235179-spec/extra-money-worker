export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    if (url.pathname === "/api/result" && request.method === "POST") {
      try {
        const body = await request.json();

        const roomCode = String(body.room_code || "").trim();
        const winnerName = String(body.winner_name || "").trim();
        const winnerScore = Number(body.winner_score ?? 0);
        const loserName = String(body.loser_name || "").trim();
        const loserScore = Number(body.loser_score ?? 0);
        const isDraw = body.is_draw ? 1 : 0;
        const playedAt = body.played_at || new Date().toISOString();

        if (!roomCode) {
          return new Response(JSON.stringify({ error: "room_code is required" }), {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }

        await env.DB.prepare(
          `INSERT OR REPLACE INTO match_results
           (room_code, winner_name, winner_score, loser_name, loser_score, is_draw, played_at)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)`
        )
          .bind(roomCode, winnerName, winnerScore, loserName, loserScore, isDraw, playedAt)
          .run();

        return new Response(JSON.stringify({ ok: true }), {
          status: 201,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      } catch (err) {
        return new Response(JSON.stringify({ error: err.message }), {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    if (url.pathname === "/api/results" && request.method === "GET") {
      const { results } = await env.DB.prepare(
        `SELECT * FROM match_results ORDER BY played_at DESC LIMIT 50`
      ).all();

      return new Response(JSON.stringify(results), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response("Not Found", { status: 404, headers: corsHeaders });
  },
};
