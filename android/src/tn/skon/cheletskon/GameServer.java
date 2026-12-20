package tn.skon.cheletskon;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.NetworkInterface;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.text.Normalizer;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Enumeration;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.UUID;

import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Chelet Skon — mini-serveur de synchronisation intégré à l'APK.
 * Même logique que l'ancien serveur Python (Termux), portée en Java :
 * aucun Termux, aucun internet nécessaire pendant la partie.
 */
public class GameServer {

    public static final int PORT = 8765;
    static final int TURN_SECONDS = 20;
    static final double INK_MAX = 2.2;
    static final int ROTATIONS = 2;
    static final int MIN_PLAYERS = 3;
    static final int MAX_PLAYERS = 8;

    static final String[][] WORDS = {
        {"Couscous", "Cuisine tunisienne"}, {"Brik à l'œuf", "Cuisine tunisienne"},
        {"Harissa", "Cuisine tunisienne"}, {"Thé à la menthe", "Cuisine tunisienne"},
        {"Makroudh", "Cuisine tunisienne"}, {"Lablabi", "Cuisine tunisienne"},
        {"Sidi Bou Saïd", "Villes et lieux"}, {"La médina", "Villes et lieux"},
        {"Le Colisée d'El Jem", "Villes et lieux"}, {"Le désert de Douz", "Villes et lieux"},
        {"Le port de Bizerte", "Villes et lieux"}, {"La Grande Mosquée de Kairouan", "Villes et lieux"},
        {"Une robe de mariée tunisienne", "Traditions"}, {"Une lanterne du ramadan", "Traditions"},
        {"Une chéchia", "Traditions"}, {"Le henné", "Traditions"},
        {"Un tapis de Kairouan", "Traditions"}, {"La poterie de Nabeul", "Traditions"},
        {"Un chameau", "Animaux"}, {"Un chat de médina", "Animaux"},
        {"Un âne", "Animaux"}, {"Un flamant rose", "Animaux"},
        {"Une cigogne", "Animaux"}, {"Un poisson", "Animaux"},
        {"Un potier", "Métiers"}, {"Un pêcheur", "Métiers"},
        {"Un vendeur de jasmin", "Métiers"}, {"Un boulanger", "Métiers"},
        {"Un tisserand", "Métiers"}, {"Un chauffeur de louage", "Métiers"},
        {"Une darbouka", "Objets du quotidien"}, {"Un narguilé", "Objets du quotidien"},
        {"Une porte bleue cloutée", "Objets du quotidien"}, {"Un couffin", "Objets du quotidien"},
        {"Une théière", "Objets du quotidien"}, {"Un vélo", "Objets du quotidien"},
        {"Un olivier", "Mer et nature"}, {"Un palmier dattier", "Mer et nature"},
        {"Une barque de pêche", "Mer et nature"}, {"Une île (Djerba)", "Mer et nature"},
        {"Un jasmin", "Mer et nature"}, {"Une figue de Barbarie", "Mer et nature"},
        {"Un joueur de mezoued", "Fête et musique"}, {"Un joueur d'oud", "Fête et musique"},
        {"Une danseuse", "Fête et musique"}, {"Une guirlande de fête", "Fête et musique"},
        {"Un drapeau tunisien", "Fête et musique"}, {"Des habits neufs de l'Aïd", "Fête et musique"},
    };

    static final String[] PLAYER_COLORS = {"#1b6ca8", "#c0392b", "#5b7f3c", "#d98e2b",
            "#7d4fa6", "#0e7c7b", "#b5446e", "#555555",
            "#8a5a2b", "#2e8b57", "#d35400", "#34495e"};

    // Les mêmes 48 mots en arabe simple (même ordre que WORDS).
    static final String[] WORDS_AR = {
        "كسكسي", "بريك بالعظمة", "هريسة", "تاي بالنعناع", "مقروض", "لبلابي",
        "سيدي بوسعيد", "المدينة العتيقة", "قصر الجم", "صحراء دوز",
        "ميناء بنزرت", "جامع القيروان الكبير",
        "كسوة عروسة تونسية", "فانوس رمضان", "شاشية", "الحنّة", "زربية القيروان", "فخار نابل",
        "جمل", "قطوس المدينة العتيقة", "حمار", "نحام وردي", "لقلق", "حوتة",
        "فخّاري", "صيّاد حوت", "بائع ياسمين", "خبّاز", "نسّاج", "سائق لواج",
        "دربوكة", "شيشة", "باب أزرق بالمسامير", "قفّة", "برّاد", "بسكلات",
        "زيتونة", "نخلة تمر", "فلوكة صيد", "جزيرة جربة",
        "ياسمين", "هندي",
        "عازف مزود", "عازف عود", "رقّاصة", "زينة الحفلة", "علم تونس", "حوايج العيد الجدد",
    };

    static String categoryLabel(String cat, String lang) {
        if (!"ar".equals(lang) || cat == null) return cat;
        switch (cat) {
            case "Cuisine tunisienne": return "المطبخ التونسي";
            case "Villes et lieux": return "مدن وأماكن";
            case "Traditions": return "تقاليد";
            case "Animaux": return "حيوانات";
            case "Métiers": return "مهن";
            case "Objets du quotidien": return "حاجات يومية";
            case "Mer et nature": return "البحر والطبيعة";
            case "Fête et musique": return "حفلات وموسيقى";
            case "Mes mots": return "كلماتي";
            default: return cat;
        }
    }

    static String wordLabel(String word, String lang) {
        if (word == null) return null;
        for (int i = 0; i < WORDS.length; i++) {
            if (WORDS[i][0].equals(word)) {
                return "ar".equals(lang) ? WORDS_AR[i] : word;
            }
            if (WORDS_AR[i].equals(word)) {
                return "ar".equals(lang) ? word : WORDS[i][0];
            }
        }
        return word; // mot personnalisé : tel que skon l'a écrit
    }

    static class Player {
        String id, name, color;
        // Jeton secret personnel : jamais publié dans l'état du jeu.
        // L'identifiant public seul ne donne aucun pouvoir (audit S1).
        String token;
        String lang = "fr"; // chaque ami choisit sa langue sur son téléphone
        int score;
    }

    static class Stroke {
        String playerId, color;
        List<double[]> points = new ArrayList<>();
    }

    private final byte[] indexHtml;
    private final byte[] soloJs;
    private final byte[] qrJs;
    private final byte[] logoWebp;
    private final byte[] homeHeroWebp;
    private final Object lock = new Object();
    private final Random random = new Random();
    private ServerSocket serverSocket;
    private volatile boolean running;

    // État de la partie (protégé par lock)
    private String phase = "lobby";
    private final List<Player> players = new ArrayList<>();
    private String hostId = null;
    private String word = null, category = null, intruderId = null, lastWord = null;
    private final List<String> intruderIds = new ArrayList<>();
    private String guesserId = null;
    // Code de partie court : l'hôte le montre (QR ou à voix haute),
    // les amis le tapent pour rejoindre. Régénéré à chaque nouvelle partie.
    private String partyCode = newPartyCode();
    private final List<Stroke> strokes = new ArrayList<>();
    private int turnIndex = 0, totalTurns = 0, voteRound = 1, round = 0;
    private int firstIndex = 0, turnStrokes = 0;
    private final List<String> playedWords = new ArrayList<>();
    private final List<String> lastIntruderIds = new ArrayList<>();
    private final List<String> skippedVoters = new ArrayList<>();
    private double inkUsed = 0.0;
    private long deadlineMs = 0;
    private final List<String> acks = new ArrayList<>();
    private final Map<String, String> votes = new LinkedHashMap<>();
    private final List<String> guessOptions = new ArrayList<>();
    private JSONObject result = null;
    private final List<String> roundPlayerIds = new ArrayList<>();
    // Options du menu (réglées par l'hôte) et pause quand l'hôte ouvre le menu.
    private int turnSeconds = TURN_SECONDS;
    private double inkMax = INK_MAX;
    private boolean paused = false;
    private long pauseStartMs = 0;
    // Catégories cochées par l'hôte (null = toutes), ses mots personnalisés,
    // mode facile (première lettre pour l'intrus, désactivé par défaut).
    private List<String> selectedCategories = null;
    private final List<String[]> customWords = new ArrayList<>();
    private boolean easyMode = false;
    // Difficulté : facile (première lettre) | normal (catégorie) |
    // difficile (catégorie secrète aussi). Deux intrus dès 6 joueurs.
    private String difficulty = "normal";
    private boolean twoIntruders = false;
    // Minuteur de discussion : 0 = sans, sinon 30/60/90 s (défaut 60).
    private int discussionSeconds = 60;
    private long discussionDeadlineMs = 0;
    // Le minuteur du tour ne démarre qu'au premier trait (correction du
    // dessin bloqué) ; sans trait pendant 120 s, le tour passe quand même.
    private long turnWaitStartMs = 0;
    static final long TURN_WAIT_MAX_MS = 120000;

    public GameServer(byte[] indexHtml, byte[] soloJs, byte[] qrJs,
                      byte[] logoWebp, byte[] homeHeroWebp) {
        this.indexHtml = indexHtml;
        this.soloJs = soloJs;
        this.qrJs = qrJs;
        this.logoWebp = logoWebp;
        this.homeHeroWebp = homeHeroWebp;
    }

    public synchronized void start(final int port) throws IOException {
        if (running) return;
        serverSocket = new ServerSocket(port);
        running = true;
        Thread t = new Thread(new Runnable() {
            @Override public void run() {
                while (running) {
                    try {
                        final Socket s = serverSocket.accept();
                        Thread c = new Thread(new Runnable() {
                            @Override public void run() { handle(s); }
                        });
                        c.setDaemon(true);
                        c.start();
                    } catch (IOException e) {
                        if (running) {
                            try { Thread.sleep(200); } catch (InterruptedException ignored) {}
                        }
                    }
                }
            }
        });
        t.setDaemon(true);
        t.start();
    }

    /** Arrête le serveur (menu Quitter sur le téléphone hôte). */
    public synchronized void stop() {
        running = false;
        try {
            if (serverSocket != null) serverSocket.close();
        } catch (IOException ignored) {
        }
        serverSocket = null;
    }

    // ---------- Logique de jeu (miroir du serveur Python) ----------

    private Player player(String pid) {
        for (Player p : players) if (p.id.equals(pid)) return p;
        return null;
    }

    private List<Player> roundPlayers() {
        List<Player> out = new ArrayList<>();
        for (String id : roundPlayerIds) {
            Player p = player(id);
            if (p != null) out.add(p);
        }
        return out.isEmpty() ? new ArrayList<>(players) : out;
    }

    private Player currentPlayer() {
        if (!"drawing".equals(phase)) return null;
        List<Player> rp = roundPlayers();
        if (rp.isEmpty()) return null;
        return rp.get((firstIndex + turnIndex) % rp.size());
    }

    /** Tous les mots : les 48 tunisiens + les mots personnalisés de l'hôte. */
    private List<String[]> allWords() {
        List<String[]> out = new ArrayList<>();
        Collections.addAll(out, WORDS);
        out.addAll(customWords);
        return out;
    }

    /** Mots des catégories cochées par l'hôte seulement. */
    private List<String[]> wordPool() {
        List<String[]> all = allWords();
        if (selectedCategories == null) return all;
        List<String[]> out = new ArrayList<>();
        for (String[] w : all) {
            if (selectedCategories.contains(w[1])) out.add(w);
        }
        return out;
    }

    /** Première lettre utile (mode facile), article enlevé. */
    static String firstLetter(String word) {
        if (word == null) return "?";
        String raw = word.trim();
        if (!raw.isEmpty() && raw.charAt(0) >= 0x0600 && raw.charAt(0) <= 0x06FF) {
            String ar = raw.startsWith("ال") ? raw.substring(2) : raw;
            return ar.isEmpty() ? "?" : ar.substring(0, 1);
        }
        String w = word.trim().replaceFirst(
                "(?i)^(un|une|le|la|les|des|du|de)\\s+", "")
                .replaceFirst("(?i)^l'", "");
        return w.isEmpty() ? "?" : w.substring(0, 1).toUpperCase();
    }

    private boolean isIntruder(String pid) {
        return pid != null && intruderIds.contains(pid);
    }

    private static String newPartyCode() {
        String alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
        Random r = new Random();
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < 4; i++) sb.append(alphabet.charAt(r.nextInt(alphabet.length())));
        return sb.toString();
    }

    private void startRound() {
        List<String[]> filtered = wordPool();
        if (filtered.isEmpty()) filtered = allWords(); // filet de sécurité
        List<String[]> pool = new ArrayList<>();
        for (String[] w : filtered) {
            if (!w[0].equals(lastWord) && !playedWords.contains(w[0])) pool.add(w);
        }
        if (pool.isEmpty()) {
            playedWords.clear();
            if (lastWord != null) playedWords.add(lastWord);
            for (String[] w : filtered) if (!w[0].equals(lastWord)) pool.add(w);
            if (pool.isEmpty()) pool = filtered;
        }
        String[] pick = pool.get(random.nextInt(pool.size()));
        word = pick[0]; category = pick[1]; lastWord = word;
        playedWords.add(word);
        firstIndex = players.isEmpty() ? 0 : round % players.size();
        roundPlayerIds.clear();
        for (Player p : players) roundPlayerIds.add(p.id);
        List<String> shuffled = new ArrayList<>(roundPlayerIds);
        Collections.shuffle(shuffled, random);
        intruderIds.clear();
        intruderIds.add(shuffled.get(0));
        if (twoIntruders && shuffled.size() >= 6) intruderIds.add(shuffled.get(1));
        // Éviter le même intrus deux manches de suite dès 4 joueurs.
        for (int attempt = 0; attempt < 12 && shuffled.size() >= 4; attempt++) {
            boolean repeat = false;
            for (String id : intruderIds) if (lastIntruderIds.contains(id)) repeat = true;
            if (!repeat) break;
            Collections.shuffle(shuffled, random);
            intruderIds.clear();
            intruderIds.add(shuffled.get(0));
            if (twoIntruders && shuffled.size() >= 6) intruderIds.add(shuffled.get(1));
        }
        lastIntruderIds.clear();
        lastIntruderIds.addAll(intruderIds);
        intruderId = intruderIds.get(0);
        guesserId = null;
        strokes.clear();
        turnIndex = 0;
        totalTurns = roundPlayerIds.size() * ROTATIONS;
        inkUsed = 0.0;
        acks.clear();
        votes.clear();
        skippedVoters.clear();
        turnStrokes = 0;
        voteRound = 1;
        guessOptions.clear();
        result = null;
        deadlineMs = 0;
        discussionDeadlineMs = 0;
        paused = false;
        round++;
        phase = "reveal";
    }

    private void beginDrawing() {
        phase = "drawing";
        inkUsed = 0.0;
        paused = false;
        // Minuteur au premier trait, pas avant.
        deadlineMs = 0;
        turnWaitStartMs = System.currentTimeMillis();
    }

    private void advanceTurn() {
        turnIndex++;
        inkUsed = 0.0;
        turnStrokes = 0;
        if (turnIndex >= totalTurns) {
            votes.clear();
            skippedVoters.clear();
            deadlineMs = 0;
            turnWaitStartMs = 0;
            if (discussionSeconds > 0) {
                phase = "discussion";
                discussionDeadlineMs = System.currentTimeMillis()
                        + discussionSeconds * 1000L;
            } else {
                phase = "vote";
                discussionDeadlineMs = 0;
            }
        } else {
            deadlineMs = 0;
            turnWaitStartMs = System.currentTimeMillis();
        }
    }

    private void finish(boolean intruderWins, String reason) {
        phase = "result";
        deadlineMs = 0;
        if (intruderWins) {
            for (String id : intruderIds) {
                Player p = player(id);
                if (p != null) p.score += 2;
            }
        } else {
            for (String pid : roundPlayerIds) {
                if (!isIntruder(pid) && player(pid) != null) player(pid).score += 1;
            }
        }
        result = new JSONObject();
        result.put("intruder_wins", intruderWins);
        result.put("reason", reason);
        result.put("intruder_id", intruderId);
        result.put("intruder_ids", new JSONArray(intruderIds));
        result.put("word", word);
        result.put("category", category);
    }

    private void resolveVotes() {
        Map<String, Integer> counts = new HashMap<>();
        for (String target : votes.values()) {
            Integer c = counts.get(target);
            counts.put(target, c == null ? 1 : c + 1);
        }
        if (counts.isEmpty()) {
            finish(true, "Aucun vote : le groupe n'a pas tranché, l'intrus s'échappe !");
            return;
        }
        int top = 0;
        for (int c : counts.values()) top = Math.max(top, c);
        List<String> leaders = new ArrayList<>();
        for (Map.Entry<String, Integer> e : counts.entrySet()) {
            if (e.getValue() == top) leaders.add(e.getKey());
        }
        if (leaders.size() > 1) {
            if (voteRound == 1) {
                voteRound = 2;
                votes.clear();
                skippedVoters.clear();
                return;
            }
            finish(true, intruderIds.size() > 1
                    ? "Égalité au second vote : le groupe n'a démasqué aucun intrus, ils s'échappent !"
                    : "Égalité au second vote : le groupe n'a pas démasqué l'intrus, il s'échappe !");
            return;
        }
        String accused = leaders.get(0);
        if (!isIntruder(accused)) {
            finish(true, intruderIds.size() > 1
                    ? "Le groupe a voté contre un innocent : les deux intrus gagnent immédiatement !"
                    : "Le groupe a voté contre un innocent : l'intrus gagne immédiatement !");
            return;
        }
        guesserId = accused;
        List<String> sameCat = new ArrayList<>();
        for (String[] w : allWords()) {
            if (w[1].equals(category) && !w[0].equals(word)) sameCat.add(w[0]);
        }
        // Catégorie pauvre (ex. un seul mot personnalisé) : compléter.
        if (sameCat.size() < 3) {
            List<String> others = new ArrayList<>();
            for (String[] w : allWords()) {
                if (!w[0].equals(word) && !sameCat.contains(w[0])) others.add(w[0]);
            }
            Collections.shuffle(others, random);
            sameCat.addAll(others);
        }
        Collections.shuffle(sameCat, random);
        guessOptions.clear();
        for (int i = 0; i < Math.min(3, sameCat.size()); i++) guessOptions.add(sameCat.get(i));
        guessOptions.add(word);
        Collections.shuffle(guessOptions, random);
        phase = "guess";
    }

    static String normalize(String text) {
        if (text == null) text = "";
        String n = Normalizer.normalize(text.trim().toLowerCase(), Normalizer.Form.NFD);
        return n.replaceAll("\\p{Mn}+", "");
    }

    private void tick() {
        if ("discussion".equals(phase) && discussionDeadlineMs > 0
                && System.currentTimeMillis() >= discussionDeadlineMs) {
            phase = "vote";
            votes.clear();
            skippedVoters.clear();
            discussionDeadlineMs = 0;
            return;
        }
        if (paused) return;
        if (!"drawing".equals(phase)) return;
        long now = System.currentTimeMillis();
        if (deadlineMs > 0 && now > deadlineMs) {
            advanceTurn();
        } else if (deadlineMs == 0 && turnWaitStartMs > 0
                && now - turnWaitStartMs > TURN_WAIT_MAX_MS) {
            // Aucun trait depuis 2 minutes : le tour passe quand même.
            advanceTurn();
        }
    }

    private JSONObject publicState(String pid) {
        return publicState(pid, null);
    }

    private boolean authenticated(String pid, String token) {
        Player p = player(pid);
        return p != null && token != null && token.equals(p.token);
    }

    private JSONObject publicState(String pid, String token) {
        tick();
        // Sans le jeton secret du joueur, aucun secret personnel n'est
        // publié : connaître un identifiant public ne suffit plus.
        Player me = authenticated(pid, token) ? player(pid) : null;
        if (me == null) pid = "";
        Player cur = currentPlayer();
        boolean inRound = roundPlayerIds.contains(pid);
        JSONObject out = new JSONObject();
        out.put("phase", phase);
        out.put("round", round);
        out.put("host_id", hostId == null ? JSONObject.NULL : hostId);
        out.put("in_round", inRound);
        JSONArray ps = new JSONArray();
        for (Player p : players) {
            JSONObject o = new JSONObject();
            o.put("id", p.id);
            o.put("name", p.name);
            o.put("color", p.color);
            o.put("score", p.score);
            o.put("in_round", roundPlayerIds.contains(p.id));
            ps.put(o);
        }
        out.put("players", ps);
        JSONArray ss = new JSONArray();
        for (Stroke st : strokes) {
            JSONObject o = new JSONObject();
            o.put("player_id", st.playerId);
            o.put("color", st.color);
            JSONArray pts = new JSONArray();
            for (double[] pt : st.points) {
                JSONArray a = new JSONArray();
                a.put(pt[0]); a.put(pt[1]);
                pts.put(a);
            }
            o.put("points", pts);
            ss.put(o);
        }
        out.put("strokes", ss);
        out.put("current_id", cur == null ? JSONObject.NULL : cur.id);
        out.put("turn_index", turnIndex);
        out.put("total_turns", totalTurns);
        boolean inkUnlimited = Double.isInfinite(inkMax);
        out.put("ink_unlimited", inkUnlimited);
        out.put("ink_remaining", inkUnlimited ? -1.0 : Math.max(0.0, inkMax - inkUsed));
        out.put("ink_max", inkUnlimited ? -1.0 : inkMax);
        out.put("turn_seconds", turnSeconds);
        out.put("paused", paused);
        out.put("easy_mode", easyMode);
        out.put("difficulty", difficulty);
        out.put("two_intruders", twoIntruders);
        out.put("discussion_seconds", discussionSeconds);
        out.put("discussion_seconds_left", "discussion".equals(phase)
                && discussionDeadlineMs > 0
                ? Math.max(0, Math.round(
                        (discussionDeadlineMs - System.currentTimeMillis()) / 1000.0))
                : JSONObject.NULL);
        // Le code de partie n'est montré qu'à l'hôte.
        if (pid != null && pid.equals(hostId)) out.put("party_code", partyCode);
        out.put("categories", selectedCategories == null
                ? JSONObject.NULL : new JSONArray(selectedCategories));
        out.put("custom_words_count", customWords.size());
        out.put("awaiting_first_stroke",
                "drawing".equals(phase) && deadlineMs == 0);
        if (deadlineMs > 0) {
            long effectiveNow = paused ? pauseStartMs : System.currentTimeMillis();
            out.put("seconds_left", Math.max(0,
                    Math.round((deadlineMs - effectiveNow) / 1000.0)));
        } else {
            out.put("seconds_left", JSONObject.NULL);
        }
        out.put("vote_round", voteRound);
        out.put("votes_cast", votes.size() + skippedVoters.size());
        JSONArray votedIds = new JSONArray();
        for (String vid : votes.keySet()) votedIds.put(vid);
        for (String vid : skippedVoters) votedIds.put(vid);
        out.put("voted_ids", votedIds);
        out.put("votes_needed", roundPlayerIds.size());
        String myVote = votes.get(pid);
        out.put("my_vote", myVote == null ? JSONObject.NULL : myVote);
        if (result == null) {
            out.put("result", JSONObject.NULL);
        } else {
            // Même manche, même mot : affiché dans la langue de chacun.
            JSONObject r = new JSONObject(result.toString());
            String lang = me == null ? "fr" : me.lang;
            r.put("word", wordLabel(result.optString("word", ""), lang));
            r.put("category", categoryLabel(
                    result.optString("category", ""), lang));
            out.put("result", r);
        }
        out.put("min_players", MIN_PLAYERS);
        if (me != null && inRound
                && ("reveal".equals(phase) || "drawing".equals(phase)
                    || "discussion".equals(phase) || "vote".equals(phase)
                    || "guess".equals(phase))) {
            JSONObject secret = new JSONObject();
            if (isIntruder(pid)) {
                secret.put("intruder", true);
                secret.put("two_intruders", intruderIds.size() > 1);
                if ("difficile".equals(difficulty)) {
                    secret.put("category", JSONObject.NULL);
                } else {
                    secret.put("category", categoryLabel(category, me.lang));
                    if ("facile".equals(difficulty)) {
                        secret.put("first_letter",
                                firstLetter(wordLabel(word, me.lang)));
                    }
                }
            } else {
                secret.put("intruder", false);
                secret.put("word", wordLabel(word, me.lang));
                secret.put("category", categoryLabel(category, me.lang));
            }
            out.put("secret", secret);
            out.put("acked", acks.contains(pid));
            out.put("acks_count", acks.size());
        }
        if ("guess".equals(phase) && pid.equals(guesserId)) {
            List<String> opts = new ArrayList<>();
            for (String w : guessOptions) {
                opts.add(wordLabel(w, me == null ? "fr" : me.lang));
            }
            out.put("guess_options", new JSONArray(opts));
        }
        return out;
    }

    // ---------- HTTP minimal ----------

    private static class Response {
        int code; String type; byte[] body;
        Response(int code, String type, byte[] body) {
            this.code = code; this.type = type; this.body = body;
        }
    }

    private static Response json(JSONObject obj, int code) {
        return new Response(code, "application/json; charset=utf-8",
                obj.toString().getBytes(StandardCharsets.UTF_8));
    }

    private static Response error(String msg, int code) {
        JSONObject o = new JSONObject();
        o.put("error", msg);
        return json(o, code);
    }

    private void handle(Socket s) {
        try {
            s.setSoTimeout(15000);
            InputStream in = s.getInputStream();
            ByteArrayOutputStream head = new ByteArrayOutputStream();
            int matched = 0;
            int b;
            while ((b = in.read()) != -1) {
                head.write(b);
                if ((matched == 0 || matched == 2) && b == '\r') matched++;
                else if ((matched == 1 || matched == 3) && b == '\n') {
                    matched++;
                    if (matched == 4) break;
                } else matched = (b == '\r') ? 1 : 0;
                if (head.size() > 65536) return;
            }
            String header = new String(head.toByteArray(), StandardCharsets.UTF_8);
            String[] lines = header.split("\r\n");
            if (lines.length == 0) return;
            String[] first = lines[0].split(" ");
            if (first.length < 2) return;
            String method = first[0];
            String rawPath = first[1];
            int contentLength = 0;
            for (String line : lines) {
                int i = line.indexOf(':');
                if (i > 0 && line.substring(0, i).trim().equalsIgnoreCase("Content-Length")) {
                    try { contentLength = Integer.parseInt(line.substring(i + 1).trim()); }
                    catch (NumberFormatException ignored) {}
                }
            }
            byte[] bodyBytes = new byte[Math.max(0, Math.min(contentLength, 1048576))];
            int read = 0;
            while (read < bodyBytes.length) {
                int n = in.read(bodyBytes, read, bodyBytes.length - read);
                if (n == -1) break;
                read += n;
            }
            Response r = route(method, rawPath,
                    new String(bodyBytes, 0, read, StandardCharsets.UTF_8));
            OutputStream out = s.getOutputStream();
            String status = r.code == 200 ? "OK" : r.code == 400 ? "Bad Request"
                    : r.code == 403 ? "Forbidden" : r.code == 404 ? "Not Found" : "Error";
            String h = "HTTP/1.1 " + r.code + " " + status + "\r\n"
                    + "Content-Type: " + r.type + "\r\n"
                    + "Content-Length: " + r.body.length + "\r\n"
                    + "Cache-Control: no-store\r\n"
                    + "Connection: close\r\n\r\n";
            out.write(h.getBytes(StandardCharsets.UTF_8));
            out.write(r.body);
            out.flush();
        } catch (Exception ignored) {
        } finally {
            try { s.close(); } catch (IOException ignored) {}
        }
    }

    private Response route(String method, String rawPath, String body) {
        String path = rawPath;
        String query = "";
        int q = rawPath.indexOf('?');
        if (q >= 0) {
            path = rawPath.substring(0, q);
            query = rawPath.substring(q + 1);
        }
        if ("GET".equals(method)) {
            if (path.equals("/") || path.equals("/index.html") || path.equals("/Chelet-Skon.html")) {
                return new Response(200, "text/html; charset=utf-8", indexHtml);
            }
            if (path.equals("/solo-engine.js")) {
                return new Response(200, "application/javascript; charset=utf-8", soloJs);
            }
            if (path.equals("/qr.js")) {
                return new Response(200, "application/javascript; charset=utf-8", qrJs);
            }
            if (path.equals("/logo.webp")) {
                return new Response(200, "image/webp", logoWebp);
            }
            if (path.equals("/home-hero.webp")) {
                return new Response(200, "image/webp", homeHeroWebp);
            }
            if (path.equals("/api/hostinfo")) {
                JSONObject o = new JSONObject();
                o.put("port", PORT);
                o.put("addresses", new JSONArray(localAddresses()));
                return json(o, 200);
            }
            if (path.equals("/api/state")) {
                String pid = "", token = "";
                for (String pair : query.split("&")) {
                    String[] kv = pair.split("=", 2);
                    if (kv.length == 2 && kv[0].equals("player_id")) {
                        try { pid = URLDecoder.decode(kv[1], "UTF-8"); }
                        catch (Exception ignored) {}
                    }
                    if (kv.length == 2 && kv[0].equals("player_token")) {
                        try { token = URLDecoder.decode(kv[1], "UTF-8"); }
                        catch (Exception ignored) {}
                    }
                }
                synchronized (lock) {
                    return json(publicState(pid, token), 200);
                }
            }
            return error("introuvable", 404);
        }
        if (!"POST".equals(method)) return error("introuvable", 404);

        JSONObject data;
        try {
            data = body.isEmpty() ? new JSONObject() : new JSONObject(body);
        } catch (Exception e) {
            data = new JSONObject();
        }
        String pid = data.optString("player_id", "");
        synchronized (lock) {
            tick();
            if (path.equals("/api/join")) {
                String name = data.optString("name", "").trim();
                if (name.length() > 20) name = name.substring(0, 20);
                if (name.isEmpty()) return error("Prénom manquant", 400);
                if (players.size() >= MAX_PLAYERS) {
                    return error("Partie complète (8 joueurs max)", 400);
                }
                // Le premier connecté est l'hôte (sans code) ; les amis
                // doivent taper le code de partie montré par l'hôte.
                if (!players.isEmpty()) {
                    String code = data.optString("party_code", "").trim()
                            .toUpperCase();
                    if (!code.equals(partyCode)) {
                        return error("Code de partie faux : demande le code "
                                + "à 4 lettres affiché chez l'hôte.", 403);
                    }
                }
                Player p = new Player();
                p.id = UUID.randomUUID().toString().replace("-", "");
                p.token = UUID.randomUUID().toString().replace("-", "")
                        + UUID.randomUUID().toString().replace("-", "");
                p.name = name;
                // Couleur au choix : palette connue et pas déjà prise.
                String wanted = data.optString("color", "").trim().toLowerCase();
                String chosen = null;
                for (String c : PLAYER_COLORS) {
                    if (c.equals(wanted)) {
                        boolean taken = false;
                        for (Player other : players) {
                            if (other.color.equals(c)) taken = true;
                        }
                        if (taken) {
                            return error("Cette couleur est déjà prise par "
                                    + "un autre joueur : choisis-en une autre.", 400);
                        }
                        chosen = c;
                    }
                }
                if (chosen == null) {
                    for (String c : PLAYER_COLORS) {
                        boolean taken = false;
                        for (Player other : players) {
                            if (other.color.equals(c)) taken = true;
                        }
                        if (!taken) { chosen = c; break; }
                    }
                }
                p.color = chosen == null
                        ? PLAYER_COLORS[players.size() % PLAYER_COLORS.length]
                        : chosen;
                p.score = 0;
                p.lang = "ar".equals(data.optString("lang", "fr")) ? "ar" : "fr";
                players.add(p);
                if (hostId == null) hostId = p.id;
                JSONObject o = new JSONObject();
                o.put("player_id", p.id);
                o.put("player_token", p.token);
                o.put("host", hostId.equals(p.id));
                o.put("state", publicState(p.id, p.token));
                return json(o, 200);
            }
            if (player(pid) == null) return error("Joueur inconnu, rejoins la partie", 400);
            if (!authenticated(pid, data.optString("player_token", ""))) {
                return error("Session expirée : rejoins la partie.", 403);
            }

            if (path.equals("/api/start")) {
                if (!pid.equals(hostId)) return error("Seul l'hôte lance la partie", 403);
                if (players.size() < MIN_PLAYERS) return error("Il faut au moins 3 joueurs", 400);
                if (twoIntruders && players.size() < 6) {
                    return error("Deux intrus : il faut au moins 6 joueurs. "
                            + "Attends d'autres amis ou désactive l'option "
                            + "dans le menu.", 400);
                }
                if (!phase.equals("lobby") && !phase.equals("result")) {
                    return error("Manche déjà en cours", 400);
                }
                startRound();
                return stateResponse(pid);
            }
            if (path.equals("/api/ack")) {
                if (phase.equals("reveal") && roundPlayerIds.contains(pid)
                        && !acks.contains(pid)) {
                    acks.add(pid);
                    if (acks.size() >= roundPlayerIds.size()) beginDrawing();
                }
                return stateResponse(pid);
            }
            if (path.equals("/api/force_drawing")) {
                if (pid.equals(hostId) && phase.equals("reveal")) beginDrawing();
                return stateResponse(pid);
            }
            if (path.equals("/api/stroke")) {
                if (paused) return error("Partie en pause (menu de l'hôte)", 400);
                Player cur = currentPlayer();
                if (cur == null || !cur.id.equals(pid)) {
                    return error("Ce n'est pas ton tour", 403);
                }
                // Premier trait du tour : le minuteur démarre maintenant.
                if (deadlineMs == 0) {
                    deadlineMs = System.currentTimeMillis() + turnSeconds * 1000L;
                    turnWaitStartMs = 0;
                }
                JSONArray pts = data.optJSONArray("points");
                List<double[]> clean = new ArrayList<>();
                if (pts != null) {
                    for (int i = 0; i < Math.min(pts.length(), 400); i++) {
                        JSONArray pt = pts.optJSONArray(i);
                        if (pt == null || pt.length() < 2) continue;
                        double x = Math.min(1.0, Math.max(0.0, pt.optDouble(0, 0)));
                        double y = Math.min(1.0, Math.max(0.0, pt.optDouble(1, 0)));
                        clean.add(new double[]{Math.round(x * 10000) / 10000.0,
                                Math.round(y * 10000) / 10000.0});
                    }
                }
                if (clean.size() < 2) return stateResponse(pid);
                if (turnStrokes >= 60) return stateResponse(pid);
                double length = strokeLength(clean);
                if (inkUsed + length > inkMax) {
                    double allowed = inkMax - inkUsed;
                    List<double[]> kept = new ArrayList<>();
                    kept.add(clean.get(0));
                    double acc = 0.0;
                    for (int i = 1; i < clean.size(); i++) {
                        double seg = dist(clean.get(i), clean.get(i - 1));
                        if (acc + seg > allowed) break;
                        acc += seg;
                        kept.add(clean.get(i));
                    }
                    clean = kept;
                    length = acc;
                    if (clean.size() < 2) {
                        advanceTurn();
                        JSONObject o = new JSONObject();
                        o.put("state", publicState(pid, player(pid).token));
                        o.put("ink_empty", true);
                        return json(o, 200);
                    }
                }
                inkUsed += length;
                Stroke st = new Stroke();
                st.playerId = pid;
                st.color = player(pid).color;
                st.points = clean;
                strokes.add(st);
                turnStrokes++;
                if (inkUsed >= inkMax - 1e-9) advanceTurn();
                return stateResponse(pid);
            }
            if (path.equals("/api/erase")) {
                // Gomme : pendant son tour seulement, ses propres traits.
                if (paused) return error("Partie en pause (menu de l'hôte)", 400);
                Player cur = currentPlayer();
                if (cur == null || !cur.id.equals(pid)) {
                    return error("Ce n'est pas ton tour", 403);
                }
                double x = Math.min(1.0, Math.max(0.0, data.optDouble("x", -1)));
                double y = Math.min(1.0, Math.max(0.0, data.optDouble("y", -1)));
                double r = 0.035;
                List<Stroke> kept = new ArrayList<>();
                for (Stroke st : strokes) {
                    boolean erase = false;
                    if (st.playerId.equals(pid)) {
                        for (int i = 1; i < st.points.size() && !erase; i++) {
                            if (pointSegDist(new double[]{x, y},
                                    st.points.get(i - 1), st.points.get(i)) <= r) {
                                erase = true;
                            }
                        }
                        if (!erase && st.points.size() == 1
                                && dist(new double[]{x, y}, st.points.get(0)) <= r) {
                            erase = true;
                        }
                    }
                    if (!erase) kept.add(st);
                }
                strokes.clear();
                strokes.addAll(kept);
                return stateResponse(pid);
            }
            if (path.equals("/api/undo")) {
                if (paused) return error("Partie en pause (menu de l'hôte)", 400);
                Player cur = currentPlayer();
                if (cur == null || !cur.id.equals(pid)) {
                    return error("Ce n'est pas ton tour", 403);
                }
                for (int i = strokes.size() - 1; i >= 0; i--) {
                    if (strokes.get(i).playerId.equals(pid)) {
                        strokes.remove(i);
                        break;
                    }
                }
                return stateResponse(pid);
            }
            if (path.equals("/api/discussion_done")) {
                // L'hôte peut passer au vote avant la fin du minuteur.
                if (!pid.equals(hostId)) {
                    return error("Seul l'hôte passe au vote", 403);
                }
                if (phase.equals("discussion")) {
                    phase = "vote";
                    votes.clear();
                    skippedVoters.clear();
                    discussionDeadlineMs = 0;
                }
                return stateResponse(pid);
            }
            if (path.equals("/api/end_turn")) {
                if (paused) return error("Partie en pause (menu de l'hôte)", 400);
                Player cur = currentPlayer();
                if (cur != null && cur.id.equals(pid)) advanceTurn();
                return stateResponse(pid);
            }
            if (path.equals("/api/vote")) {
                if (!phase.equals("vote") || !roundPlayerIds.contains(pid)) {
                    return error("Le vote n'est pas encore ouvert : terminez "
                        + "d'abord le dessin. Si l'écran reste bloqué, "
                        + "l'hôte peut recommencer la manche depuis le menu ☰.", 400);
                }
                String target = data.optString("target_id", "");
                if (!roundPlayerIds.contains(target) || target.equals(pid)) {
                    return error("Choisis le prénom d'un autre joueur, puis valide ton vote.", 400);
                }
                votes.put(pid, target);
                skippedVoters.remove(pid);
                if (votes.size() + skippedVoters.size() >= roundPlayerIds.size()) {
                    resolveVotes();
                }
                return stateResponse(pid);
            }
            if (path.equals("/api/skip_absent")) {
                // Joueur parti : l'hôte continue sans les absents, le vote
                // ne reste jamais bloqué.
                if (!pid.equals(hostId)) {
                    return error("Seul l'hôte continue sans les absents", 403);
                }
                if (phase.equals("vote")) {
                    for (String rid : roundPlayerIds) {
                        if (!votes.containsKey(rid) && !skippedVoters.contains(rid)) {
                            skippedVoters.add(rid);
                        }
                    }
                    resolveVotes();
                } else if (phase.equals("reveal")) {
                    beginDrawing();
                } else if (phase.equals("drawing")) {
                    advanceTurn();
                } else if (phase.equals("guess")) {
                    finish(false, intruderIds.size() > 1
                            ? "L'intrus démasqué n'a pas trouvé le mot : le groupe gagne, l'autre intrus aussi est révélé !"
                            : "L'intrus démasqué n'a pas trouvé le mot : le groupe gagne !");
                }
                return stateResponse(pid);
            }
            if (path.equals("/api/guess")) {
                if (!phase.equals("guess") || !pid.equals(guesserId)) {
                    return error("Pas à toi de deviner", 403);
                }
                String guess = normalize(data.optString("guess", ""));
                if (!guess.isEmpty() && (guess.equals(normalize(word))
                        || guess.equals(normalize(wordLabel(word, "ar"))))) {
                    finish(true, intruderIds.size() > 1
                            ? "Démasqué, un intrus a deviné le mot secret : les deux intrus gagnent !"
                            : "Démasqué, l'intrus a deviné le mot secret : il gagne !");
                } else {
                    finish(false, intruderIds.size() > 1
                            ? "L'intrus démasqué n'a pas trouvé le mot : le groupe gagne, l'autre intrus aussi est révélé !"
                            : "L'intrus démasqué n'a pas trouvé le mot : le groupe gagne !");
                }
                return stateResponse(pid);
            }
            if (path.equals("/api/restart")) {
                // Menu : recommencer la manche, même en pleine partie (hôte).
                if (!pid.equals(hostId)) return error("Seul l'hôte recommence la manche", 403);
                if (players.size() < MIN_PLAYERS) return error("Il faut au moins 3 joueurs", 400);
                if (twoIntruders && players.size() < 6) {
                    return error("Deux intrus : il faut au moins 6 joueurs.", 400);
                }
                startRound();
                return stateResponse(pid);
            }
            if (path.equals("/api/lang")) {
                // Chaque joueur peut changer sa langue sur son téléphone.
                Player me = player(pid);
                me.lang = "ar".equals(data.optString("lang", "fr")) ? "ar" : "fr";
                return stateResponse(pid);
            }
            if (path.equals("/api/options")) {
                if (!pid.equals(hostId)) return error("Seul l'hôte règle les options", 403);
                int ts = data.optInt("turn_seconds", turnSeconds);
                if (ts == 10 || ts == 20 || ts == 30) turnSeconds = ts;
                if (data.has("ink_unlimited")) {
                    inkMax = data.optBoolean("ink_unlimited", false)
                            ? Double.POSITIVE_INFINITY : INK_MAX;
                }
                if (data.has("easy_mode")) {
                    easyMode = data.optBoolean("easy_mode", false);
                    difficulty = easyMode ? "facile" : "normal";
                }
                if (data.has("difficulty")) {
                    String d = data.optString("difficulty", "normal");
                    if (d.equals("facile") || d.equals("normal")
                            || d.equals("difficile")) {
                        difficulty = d;
                        easyMode = d.equals("facile");
                    }
                }
                if (data.has("two_intruders")) {
                    twoIntruders = data.optBoolean("two_intruders", false);
                }
                if (data.has("discussion_seconds")) {
                    int ds = data.optInt("discussion_seconds", discussionSeconds);
                    if (ds == 0 || ds == 30 || ds == 60 || ds == 90) {
                        discussionSeconds = ds;
                    }
                }
                if (data.has("categories") && !data.isNull("categories")) {
                    JSONArray arr = data.optJSONArray("categories");
                    List<String> cats = new ArrayList<>();
                    if (arr != null) {
                        for (int i = 0; i < arr.length() && cats.size() < 30; i++) {
                            String c = arr.optString(i, "").trim();
                            if (!c.isEmpty() && c.length() <= 40 && !cats.contains(c)) {
                                cats.add(c);
                            }
                        }
                    }
                    if (cats.isEmpty()) {
                        return error("Choisis au moins une catégorie", 400);
                    }
                    selectedCategories = cats;
                } else if (data.has("categories")) {
                    selectedCategories = null; // null = toutes les catégories
                }
                if (data.has("custom_words")) {
                    JSONArray arr = data.optJSONArray("custom_words");
                    List<String[]> cleaned = new ArrayList<>();
                    List<String> seen = new ArrayList<>();
                    if (arr != null) {
                        for (int i = 0; i < arr.length() && cleaned.size() < 100; i++) {
                            JSONObject o = arr.optJSONObject(i);
                            if (o == null) continue;
                            String w = o.optString("word", "").trim();
                            String c = o.optString("category", "Mes mots").trim();
                            if (w.length() < 2) continue;
                            if (w.length() > 40) w = w.substring(0, 40);
                            if (c.isEmpty()) c = "Mes mots";
                            if (c.length() > 40) c = c.substring(0, 40);
                            String key = normalize(w);
                            if (seen.contains(key)) continue;
                            seen.add(key);
                            cleaned.add(new String[]{w, c});
                        }
                    }
                    customWords.clear();
                    customWords.addAll(cleaned);
                }
                return stateResponse(pid);
            }
            if (path.equals("/api/pause")) {
                if (!pid.equals(hostId)) return error("Seul l'hôte met en pause", 403);
                boolean want = data.optBoolean("paused", false);
                if (want && !paused && "drawing".equals(phase) && deadlineMs > 0) {
                    paused = true;
                    pauseStartMs = System.currentTimeMillis();
                } else if (!want && paused) {
                    paused = false;
                    if (deadlineMs > 0) {
                        deadlineMs += System.currentTimeMillis() - pauseStartMs;
                    }
                }
                return stateResponse(pid);
            }
            if (path.equals("/api/reset")) {
                if (!pid.equals(hostId)) return error("Seul l'hôte réinitialise", 403);
                phase = "lobby";
                word = category = intruderId = lastWord = null;
                intruderIds.clear();
                guesserId = null;
                discussionDeadlineMs = 0;
                strokes.clear();
                turnIndex = totalTurns = 0;
                inkUsed = 0.0;
                deadlineMs = 0;
                acks.clear();
                votes.clear();
                skippedVoters.clear();
                playedWords.clear();
                lastIntruderIds.clear();
                firstIndex = 0;
                turnStrokes = 0;
                partyCode = newPartyCode();
                voteRound = 1;
                guessOptions.clear();
                result = null;
                round = 0;
                paused = false;
                roundPlayerIds.clear();
                for (Player p : players) p.score = 0;
                return stateResponse(pid);
            }
            return error("introuvable", 404);
        }
    }

    private Response stateResponse(String pid) {
        JSONObject o = new JSONObject();
        Player me = player(pid);
        o.put("state", publicState(pid, me == null ? null : me.token));
        return json(o, 200);
    }

    private static double dist(double[] a, double[] b) {
        double dx = a[0] - b[0], dy = a[1] - b[1];
        return Math.sqrt(dx * dx + dy * dy);
    }

    private static double pointSegDist(double[] p, double[] a, double[] b) {
        double dx = b[0] - a[0], dy = b[1] - a[1];
        double len2 = dx * dx + dy * dy;
        double t = len2 == 0 ? 0 : Math.max(0, Math.min(1,
                ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len2));
        return dist(p, new double[]{a[0] + t * dx, a[1] + t * dy});
    }

    private static double strokeLength(List<double[]> pts) {
        double len = 0.0;
        for (int i = 1; i < pts.size(); i++) len += dist(pts.get(i), pts.get(i - 1));
        return len;
    }

    /** Adresses IPv4 locales (point d'accès, Wi-Fi) à donner aux amis. */
    static List<String> localAddresses() {
        List<String> out = new ArrayList<>();
        try {
            Enumeration<NetworkInterface> ifs = NetworkInterface.getNetworkInterfaces();
            while (ifs.hasMoreElements()) {
                NetworkInterface ni = ifs.nextElement();
                if (!ni.isUp() || ni.isLoopback()) continue;
                Enumeration<InetAddress> addrs = ni.getInetAddresses();
                while (addrs.hasMoreElements()) {
                    InetAddress a = addrs.nextElement();
                    if (a instanceof Inet4Address && !a.isLoopbackAddress()) {
                        out.add(a.getHostAddress());
                    }
                }
            }
        } catch (Exception ignored) {
        }
        // L'adresse habituelle du point d'accès Android en premier.
        Collections.sort(out, (x, y) -> {
            int rx = x.startsWith("192.168.43.") ? 0 : 1;
            int ry = y.startsWith("192.168.43.") ? 0 : 1;
            return rx - ry;
        });
        return out;
    }
}
