package vn.ksvh.qc.notification.telegram;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Token nằm trong URL của Bot API nên lỗi ném ra không được kèm URL. */
@Component
@RequiredArgsConstructor
class HttpTelegramClient implements TelegramClient {

    private static final String API = "https://api.telegram.org/bot";
    private static final int POLL_SECONDS = 25;

    private final TelegramProperties properties;
    private final JsonMapper jsonMapper;
    private final HttpClient client = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(5))
            .followRedirects(HttpClient.Redirect.NEVER)
            .build();

    @Override
    public SendResult sendMessage(long chatId, String html, String buttonUrl) throws IOException, InterruptedException {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("chat_id", chatId);
        body.put("text", html);
        body.put("parse_mode", "HTML");
        body.put("link_preview_options", Map.of("is_disabled", true));
        if (buttonUrl != null) {
            body.put("reply_markup", Map.of("inline_keyboard",
                    List.of(List.of(Map.of("text", "Mở trong KSVH QC", "url", buttonUrl)))));
        }
        JsonNode res = call("sendMessage", body, 10);
        return res.path("ok").asBoolean(false)
                ? new SendResult(200, null)
                : new SendResult(res.path("error_code").asInt(500), res.path("description").asString(""));
    }

    @Override
    public List<Update> getUpdates(long offset) throws IOException, InterruptedException {
        JsonNode res = call("getUpdates",
                Map.of("offset", offset, "timeout", POLL_SECONDS, "allowed_updates", List.of("message")), POLL_SECONDS + 10);
        if (!res.path("ok").asBoolean(false)) {
            throw new IOException("Telegram trả lỗi " + res.path("error_code").asInt(0) + ": " + res.path("description").asString(""));
        }
        List<Update> updates = new ArrayList<>();
        for (JsonNode u : res.path("result")) {
            JsonNode message = u.path("message");
            boolean privateChat = "private".equals(message.path("chat").path("type").asString(""));
            updates.add(new Update(u.path("update_id").asLong(),
                    privateChat ? message.path("chat").path("id").asLong() : null,
                    senderName(message.path("from")),
                    message.path("text").asString("")));
        }
        return updates;
    }

    private static String senderName(JsonNode from) {
        String name = (from.path("first_name").asString("") + " " + from.path("last_name").asString("")).trim();
        return name.isEmpty() ? from.path("username").asString("") : name;
    }

    private JsonNode call(String method, Map<String, ?> body, int timeoutSeconds) throws IOException, InterruptedException {
        HttpRequest request;
        try {
            request = HttpRequest.newBuilder(URI.create(API + properties.botToken() + "/" + method))
                    .timeout(Duration.ofSeconds(timeoutSeconds))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(jsonMapper.writeValueAsString(body)))
                    .build();
        } catch (IllegalArgumentException e) {
            throw new IOException("Token bot Telegram không đúng định dạng");
        }
        HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
        try {
            return jsonMapper.readTree(response.body());
        } catch (JacksonException e) {
            throw new IOException("Telegram trả về dữ liệu lạ (HTTP " + response.statusCode() + ")");
        }
    }
}
