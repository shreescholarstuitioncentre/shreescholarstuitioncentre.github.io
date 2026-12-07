/* =========================================================
   sstc-coverflow.js
   Notes (#ntSubjects) aur E-Book (.subject-carousel) ke subject cards ko
   Coverflow me badalta hai. Purana JS / ids / click logic same rehta hai:
   - Side wale card par tap  -> pehle wo center me aata hai
   - Center card par tap     -> purana click chalta hai (chapters khulte hain)
   student-page.js aur student-notes.js ke BAAD load karein.
   ========================================================= */
(function () {
    "use strict";

    var TARGETS = [
        { selector: "#ntSubjects",      cardSel: ".nt-subject",   kind: "notes",  label: "Notes subjects" },
        { selector: ".subject-carousel", cardSel: ".subject-card", kind: "ebook",  label: "E-Book subjects" }
    ];

    var CARD_COUNT_SEL = ".nt-subject-count, .subject-chapter-count";
    var CARD_TITLE_SEL = ".nt-subject-body h4, .subject-card-content h3";

    var built = [];

    function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

    function getCards(st) {
        return Array.prototype.filter.call(st.stage.children, function (el) {
            return el.matches(st.cardSel) && !el.classList.contains("is-hidden");
        });
    }

    function cssNum(el, name, fallback) {
        var v = parseFloat(getComputedStyle(el).getPropertyValue(name));
        return isNaN(v) ? fallback : v;
    }

    /* ---------- layout ---------- */

    function layout(st) {

        var cards = getCards(st);
        var n = cards.length;

        st.stage.classList.toggle("cf-stage", n > 0);
        st.dock.hidden = n === 0;
        st.dots.hidden = n === 0;

        if (n === 0) { return; }

        /* naye cards ko class do */
        Array.prototype.forEach.call(st.stage.children, function (el) {
            if (el.matches(st.cardSel) && !el.classList.contains("cf-card")) {
                el.classList.add("cf-card");
                el.setAttribute("tabindex", "0");
            }
        });

        if (st.cur === null) { st.cur = Math.floor((n - 1) / 2); }
        st.cur = clamp(st.cur, 0, n - 1);

        var w = cssNum(st.stage, "--cf-w", 210);
        var sw = st.stage.clientWidth || 800;
        var maxShow = sw < 480 ? 1 : (sw < 820 ? 2 : 3);
        var narrow = sw < 700;

        var first = w * (narrow ? 0.74 : 0.80);
        var step  = w * (narrow ? 0.26 : 0.34);

        cards.forEach(function (card, i) {

            var off = i - st.cur;
            var a = Math.abs(off);
            var s = off < 0 ? -1 : 1;

            var tf, op, pe;

            if (off === 0) {
                tf = "translateX(-50%) translateZ(80px) scale(1.04)";
                op = 1; pe = "auto";
            }
            else {
                var x = s * (first + (a - 1) * step);
                var z = -(70 + a * 80);
                tf = "translateX(calc(-50% + " + x + "px)) translateZ(" + z + "px) rotateY(" + (s * 50) + "deg)";
                op = a > maxShow ? 0 : 1;
                pe = a > maxShow ? "none" : "auto";
            }

            card.setAttribute("data-cf", String(off));
            card.__cfBase = tf;
            card.style.transform = tf;
            card.style.opacity = op;
            card.style.pointerEvents = pe;
            card.style.zIndex = String(100 - a);
            card.setAttribute("aria-hidden", a > maxShow ? "true" : "false");
        });

        /* dock */
        var center = cards[st.cur];
        var titleEl = center.querySelector(CARD_TITLE_SEL);
        var countEl = center.querySelector(CARD_COUNT_SEL);

        var name = titleEl ? titleEl.textContent.trim() : "";
        var meta = (st.cur + 1) + " / " + n +
            (countEl ? "  •  " + countEl.textContent.trim() : "") +
            "  •  open karne ke liye card par tap karein";

        if (st.name.textContent !== name) {
            st.name.textContent = name;
            st.name.style.animation = "none";
            void st.name.offsetWidth;
            st.name.style.animation = "";
        }

        st.meta.textContent = meta;
        st.prev.disabled = st.cur <= 0;
        st.next.disabled = st.cur >= n - 1;

        /* dots */
        if (n > 12) {
            st.dots.innerHTML = "";
        }
        else if (st.dots.children.length !== n) {

            st.dots.innerHTML = "";

            for (var d = 0; d < n; d++) {
                (function (idx) {
                    var b = document.createElement("button");
                    b.type = "button";
                    b.className = "cf-dot";
                    b.setAttribute("aria-label", "Subject " + (idx + 1));
                    b.addEventListener("click", function () { goTo(st, idx); });
                    st.dots.appendChild(b);
                })(d);
            }
        }

        Array.prototype.forEach.call(st.dots.children, function (b, idx) {
            b.classList.toggle("on", idx === st.cur);
        });
    }

    function goTo(st, index) {
        var n = getCards(st).length;
        var next = clamp(index, 0, n - 1);
        if (next === st.cur) { return; }
        st.cur = next;
        layout(st);
    }

    function schedule(st) {
        if (st.raf) { return; }
        st.raf = requestAnimationFrame(function () {
            st.raf = 0;
            layout(st);
        });
    }

    /* ---------- build ---------- */

    function build(target, stage) {

        var host = stage.closest(".subject-carousel-wrapper") || stage;

        var st = {
            stage: stage, host: host, cardSel: target.cardSel, kind: target.kind,
            cur: null, raf: 0, dragged: false
        };

        stage.__cf = st;

        stage.classList.add("cf-stage", "cf-kind-" + target.kind);
        stage.setAttribute("tabindex", "0");
        stage.setAttribute("role", "group");
        stage.setAttribute("aria-roledescription", "carousel");
        stage.setAttribute("aria-label", target.label + " — left/right arrow se badlein");

        if (host !== stage) { host.classList.add("cf-on"); }

        /* dock: prev | naam + meta | next, uske neeche dots */
        var dock = document.createElement("div");
        dock.className = "cf-dock cf-kind-" + target.kind;

        st.prev = document.createElement("button");
        st.prev.type = "button";
        st.prev.className = "cf-nav";
        st.prev.setAttribute("aria-label", "Previous subject");
        st.prev.textContent = "‹";

        st.next = document.createElement("button");
        st.next.type = "button";
        st.next.className = "cf-nav";
        st.next.setAttribute("aria-label", "Next subject");
        st.next.textContent = "›";

        var text = document.createElement("div");
        text.className = "cf-dock-text";
        text.setAttribute("aria-live", "polite");

        st.name = document.createElement("span");
        st.name.className = "cf-dock-name";
        st.meta = document.createElement("span");
        st.meta.className = "cf-dock-meta";

        text.appendChild(st.name);
        text.appendChild(st.meta);
        dock.appendChild(st.prev);
        dock.appendChild(text);
        dock.appendChild(st.next);

        st.dots = document.createElement("div");
        st.dots.className = "cf-dots cf-kind-" + target.kind;

        st.dock = dock;

        host.parentNode.insertBefore(dock, host.nextSibling);
        host.parentNode.insertBefore(st.dots, dock.nextSibling);

        st.prev.addEventListener("click", function () { goTo(st, st.cur - 1); });
        st.next.addEventListener("click", function () { goTo(st, st.cur + 1); });

        bindInput(st);

        /* cards badlen par (render / filter / rent status) dobara layout */
        new MutationObserver(function () { schedule(st); })
            .observe(stage, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });

        window.addEventListener("resize", function () { schedule(st); });

        layout(st);
        built.push(st);
    }

    /* ---------- input: click, keys, drag, wheel, tilt ---------- */

    function bindInput(st) {

        var stage = st.stage;

        /* Side card par click/Enter: pehle center karo, purana handler mat chalao */
        stage.addEventListener("click", function (e) {

            if (st.dragged) {
                e.stopPropagation(); e.preventDefault();
                st.dragged = false;
                return;
            }

            var card = e.target.closest(".cf-card");
            if (!card) { return; }

            if (card.getAttribute("data-cf") !== "0") {
                e.stopPropagation(); e.preventDefault();
                goTo(st, getCards(st).indexOf(card));
            }
        }, true);

        stage.addEventListener("keydown", function (e) {

            if (e.key === "ArrowLeft")  { e.preventDefault(); goTo(st, st.cur - 1); return; }
            if (e.key === "ArrowRight") { e.preventDefault(); goTo(st, st.cur + 1); return; }
            if (e.key === "Home")       { e.preventDefault(); goTo(st, 0); return; }
            if (e.key === "End")        { e.preventDefault(); goTo(st, 1e6); return; }

            if (e.key === "Enter" || e.key === " ") {

                var card = e.target.closest && e.target.closest(".cf-card");

                if (card && e.target === card && card.getAttribute("data-cf") !== "0") {
                    e.stopPropagation(); e.preventDefault();
                    goTo(st, getCards(st).indexOf(card));
                }
            }
        }, true);

        /* Tab se kisi card par focus aaye to use center me lao */
        stage.addEventListener("focusin", function (e) {

            var card = e.target.closest(".cf-card");

            if (card && card.getAttribute("data-cf") !== "0") {
                goTo(st, getCards(st).indexOf(card));
            }
        });

        /* Drag / swipe */
        var startX = 0, startCur = 0, down = false;

        stage.addEventListener("pointerdown", function (e) {
            if (e.pointerType === "mouse" && e.button !== 0) { return; }
            down = true;
            st.dragged = false;
            startX = e.clientX;
            startCur = st.cur;
        });

        stage.addEventListener("pointermove", function (e) {

            if (down) {

                var dx = e.clientX - startX;

                if (Math.abs(dx) > 8 && !st.dragged) {
                    st.dragged = true;
                    stage.classList.add("cf-dragging");
                    try { stage.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
                }

                if (st.dragged) {
                    goTo(st, startCur - Math.round(dx / 70));
                }

                return;
            }

            if (e.pointerType === "mouse") { tilt(st, e); }
        });

        function end() {
            down = false;
            stage.classList.remove("cf-dragging");
            /* click event aane ke baad dragged reset hota hai; na aaye to thodi der me */
            setTimeout(function () { st.dragged = false; }, 60);
        }

        stage.addEventListener("pointerup", end);
        stage.addEventListener("pointercancel", end);

        stage.addEventListener("pointerleave", function () { resetTilt(st); });

        /* Trackpad / mouse horizontal wheel */
        var lastWheel = 0;

        stage.addEventListener("wheel", function (e) {

            if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 8) { return; }

            e.preventDefault();

            var now = Date.now();
            if (now - lastWheel < 260) { return; }
            lastWheel = now;

            goTo(st, st.cur + (e.deltaX > 0 ? 1 : -1));
        }, { passive: false });
    }

    /* Center card halka 3D tilt + shine */

    function tilt(st, e) {

        var cards = getCards(st);
        var card = cards[st.cur];

        if (!card || !card.__cfBase) { return; }

        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width;
        var py = (e.clientY - r.top) / r.height;

        if (px < 0 || px > 1 || py < 0 || py > 1) { resetTilt(st); return; }

        card.style.transition = "transform .12s ease-out, opacity .45s ease, filter .45s ease, box-shadow .45s ease";
        card.style.transform = card.__cfBase +
            " rotateX(" + (-(py - .5) * 10).toFixed(2) + "deg) rotateY(" + ((px - .5) * 12).toFixed(2) + "deg)";
        card.style.setProperty("--mx", px.toFixed(3));
    }

    function resetTilt(st) {

        var card = getCards(st)[st.cur];

        if (card && card.__cfBase) {
            card.style.transition = "";
            card.style.transform = card.__cfBase;
        }
    }

    /* ---------- start ---------- */

    function scan() {

        TARGETS.forEach(function (t) {

            var stage = document.querySelector(t.selector);

            if (stage && !stage.__cf) {
                build(t, stage);
            }
        });

        return TARGETS.every(function (t) {
            var el = document.querySelector(t.selector);
            return el && el.__cf;
        });
    }

    function start() {

        if (scan()) { return; }

        var tries = 0;

        var timer = setInterval(function () {
            tries++;
            if (scan() || tries > 40) { clearInterval(timer); }
        }, 500);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", start);
    }
    else {
        start();
    }

    document.addEventListener("sstcStudentLoaded", scan);
})();
