'use client';
import { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useStore, inr } from "../store";
import { useI18n } from "../i18n";
import { Words, useReveals } from "../components/ui";
import { ING, RECIPES, RECIPE_CATS } from "../data/content";

const norm = (x) => String(x).toLowerCase();

export default function Recipes() {
  const { t, lang } = useI18n();
  const root = useRef();
  const { products, addToCart, notify, setCartOpen } = useStore();
  const [have, setHave] = useState([]);
  const [open, setOpen] = useState(null);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  useReveals(root, [lang]);
  const toggle = (k) =>
    setHave((h) => (h.includes(k) ? h.filter((x) => x !== k) : [...h, k]));
  // searchable text per recipe: name (EN+HI), category (EN+HI), diet, every ingredient name (EN+HI) and the description
  const hay = useMemo(
    () =>
      Object.fromEntries(
        RECIPES.map((r) => [
          r.id,
          norm(
            [
              r.en,
              r.hi,
              r.cat,
              RECIPE_CATS[r.cat],
              r.diet,
              r.desc.en,
              r.desc.hi,
              ...r.ing.flatMap((i) => [ING[i][0], ING[i][1]]),
            ].join(" "),
          ),
        ]),
      ),
    [],
  );
  const term = norm(q.trim());
  const ranked = useMemo(
    () =>
      RECIPES.map((r) => {
        const m = r.ing.filter((i) => have.includes(i));
        return {
          ...r,
          m,
          miss: r.ing.filter((i) => !have.includes(i)),
          score: m.length / r.ing.length,
        };
      })
        .filter(
          (r) =>
            (!have.length || r.m.length) &&
            (cat === "all" || r.cat === cat) &&
            (!term || term.split(/\s+/).every((w) => hay[r.id].includes(w))),
        )
        .sort((a, b) => b.score - a.score),
    [have, term, cat, hay],
  );
  const addMissing = (r) => {
    let added = 0;
    let blocked = 0;
    r.miss.forEach((i) => {
      const res = addToCart(ING[i][2], 1);
      if (res.ok) added++;
      else blocked++;
    });
    if (added) {
      notify(
        blocked
          ? t("{n} added — {b} unavailable right now", { n: added, b: blocked })
          : t("{n} missing ingredients added to cart", { n: added }),
      );
      setCartOpen(true);
    } else
      notify(
        t("None of the missing ingredients are in stock right now"),
        "err",
      );
  };
  const price = (id) => products.find((p) => p.id === id)?.price;
  const cats = ["all", ...Object.keys(RECIPE_CATS)];
  return (
    <div ref={root} className="page wrap">
      <header className="page-head">
        <p className="eyebrow">{t("Recipe finder")}</p>
        <Words as="h1" className="h1" text={t("What's in your kitchen?")} />
        <p className="lead" data-reveal>
          {t(
            "Search by dish, ingredient or category — or tap the ingredients you already have. We will suggest what you can cook and add the rest to your basket.",
          )}
        </p>
      </header>
      <div className="rsearch" data-reveal role="search">
        <svg className="hs-ico" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7.5" /><path d="m20 20-3.5-3.5" /></svg>
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t("Search recipes, ingredients, categories…")}
          aria-label={t("Search recipes")}
        />
        {q && (
          <button
            type="button"
            onClick={() => setQ("")}
            aria-label="Clear search"
          >
            ✕
          </button>
        )}
      </div>
      <div className="pills" data-reveal>
        {cats.map((c) => (
          <button
            key={c}
            className={cat === c ? "on" : ""}
            onClick={() => setCat(c)}
          >
            {c === "all" ? t("All") : lang === "hi" ? RECIPE_CATS[c] : c}
          </button>
        ))}
      </div>
      <div className="ing-chips" data-reveal>
        {Object.entries(ING).map(([k, v]) => (
          <button
            key={k}
            className={have.includes(k) ? "on" : ""}
            onClick={() => toggle(k)}
            data-cursor="hover"
          >
            {lang === "hi" ? v[1] : v[0]}
          </button>
        ))}
        {have.length > 0 && (
          <button className="clear" onClick={() => setHave([])}>
            ✕ {t("Clear")}
          </button>
        )}
      </div>
      <p className="muted small" aria-live="polite">
        {ranked.length} {t("recipes")} ·{" "}
        {have.length
          ? t("{n} ingredients selected · salt, oil & water assumed", {
              n: have.length,
            })
          : t("Select ingredients to match what you have")}
      </p>
      <motion.div layout className="grid3 recipes">
        <AnimatePresence>
          {ranked.map((r) => (
            <motion.article
              layout
              key={r.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className={`recipe ${open === r.id ? "open" : ""}`}
            >
              <div className="recipe-top">
                <span className="r-emoji">{r.emoji}</span>
                <div>
                  <h3>{lang === "hi" ? r.hi : r.en}</h3>
                  <p className="mono">
                    ⏱ {r.time} min · {t(r.level)} · 🍽 {r.serves}
                  </p>
                </div>
                <div
                  className="ring"
                  style={{ "--p": Math.round(r.score * 100) }}
                >
                  <b>{Math.round(r.score * 100)}%</b>
                </div>
              </div>
              <p className="r-tags">
                <span>{lang === "hi" ? RECIPE_CATS[r.cat] : r.cat}</span>
                <span>{r.diet}</span>
              </p>
              <p className="muted">{r.desc[lang]}</p>
              <div className="r-ing">
                {r.ing.map((i) => (
                  <span key={i} className={have.includes(i) ? "have" : "miss"}>
                    {have.includes(i) ? "✓" : "+"}{" "}
                    {lang === "hi" ? ING[i][1] : ING[i][0]}
                  </span>
                ))}
              </div>
              <div className="r-actions">
                <button
                  className="btn-sm"
                  onClick={() => setOpen(open === r.id ? null : r.id)}
                  data-cursor="hover"
                  aria-expanded={open === r.id}
                >
                  {open === r.id ? t("Hide method") : t("View method")}
                </button>
                {r.miss.length > 0 && (
                  <button
                    className="btn-sm sun"
                    onClick={() => addMissing(r)}
                    data-cursor="hover"
                  >
                    🛒 {t("Add {n} missing", { n: r.miss.length })}
                  </button>
                )}
              </div>
              <AnimatePresence>
                {open === r.id && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="r-detail"
                  >
                    <h4>
                      {t("Ingredients")} · {t("serves")} {r.serves}
                    </h4>
                    <ul className="r-qty">
                      {r.ing.map((i) => (
                        <li key={i}>
                          <span>{lang === "hi" ? ING[i][1] : ING[i][0]}</span>
                          <b>{r.qty?.[i] || "—"}</b>
                          {price(ING[i][2]) && (
                            <small>{inr(price(ING[i][2]))}</small>
                          )}
                        </li>
                      ))}
                    </ul>
                    <h4>{t("Method")}</h4>
                    <ol className="steps">
                      {(lang === "hi" && r.hiSteps?.length
                        ? r.hiSteps
                        : r.steps
                      ).map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ol>
                    {r.tip && (
                      <p className="r-note">
                        💡 <b>{t("Cook's tip")}:</b> {r.tip}
                      </p>
                    )}
                    {r.why && (
                      <p className="r-note">
                        🌱 <b>{t("Why organic")}:</b> {r.why}
                      </p>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.article>
          ))}
        </AnimatePresence>
      </motion.div>
      {!ranked.length && (
        <div className="empty">
          <span>🍽️</span>
          <p>
            {t(
              "No recipe matches yet — try a different search or fewer ingredients.",
            )}
          </p>
          <button
            className="link"
            onClick={() => {
              setQ("");
              setHave([]);
              setCat("all");
            }}
          >
            {t("Reset filters")}
          </button>
        </div>
      )}
    </div>
  );
}
