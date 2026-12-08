'use client';
import { Fragment, useMemo, useRef, useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from '../router';
import { AnimatePresence, motion } from "framer-motion";
import {
  useStore,
  inr,
  getStage,
  useNow,
  rid,
  isLive,
  vaultOf,
} from "../store";
import { useI18n } from "../i18n";
import {
  Stars,
  OrderTimeline,
  LineChart,
  BarChart,
  Donut,
  useReveals,
  useSellerRating,
  EcoCounter,
  RatingBadge,
  RefundModal,
} from "../components/ui";
import LocationPicker from "../components/LocationPicker";
import {
  CATS,
  SELLERS,
  STAGES,
  MANDI,
  FARMERS,
  CAT_STYLE,
  CITIES,
  STATES,
  FARM_PRODUCE,
} from "../data/catalog";
import { GALLERY } from "../data/gallery";

const Stat = ({ icon, label, value, sub, tone }) => (
  <div className={`kpi ${tone || ""}`}>
    <span className="kpi-i">{icon}</span>
    <small>{label}</small>
    <b>{value}</b>
    {sub && <em>{sub}</em>}
  </div>
);
const Card = ({ title, children, right, className = "" }) => (
  <section
    className={`dcard ${className}`}
    {...(/olist|scroll-box/.test(className)
      ? { "data-lenis-prevent": "" }
      : {})}
  >
    <header>
      <h3>{title}</h3>
      {right}
    </header>
    {children}
  </section>
);
const Empty = ({ icon = "🌾", text }) => (
  <div className="empty small">
    <span>{icon}</span>
    <p>{text}</p>
  </div>
);

function RatingBanner({ id }) {
  const { t } = useI18n();
  const { rating, count, list } = useSellerRating(id);
  const isF = id[0] === "f";
  const dist = [5, 4, 3, 2, 1].map((n) => ({
    n,
    c: list.filter((r) => r.rating === n).length,
  }));
  return (
    <div className="rating-banner">
      <div className="rbn-score">
        <small className="mono">{t("Your rating")}</small>
        <b>{rating.toFixed(1)}</b>
        <Stars value={rating} size={20} />
        <small>
          {count} {t("reviews")}
        </small>
      </div>
      <div className="rbn-dist">
        {dist.map((d) => (
          <div key={d.n}>
            <span>{d.n}★</span>
            <div className="prog">
              <i
                style={{
                  width: `${list.length ? (d.c / list.length) * 100 : 0}%`,
                }}
              />
            </div>
            <span>{d.c}</span>
          </div>
        ))}
      </div>
      <Link className="btn-sm sun" to={`/${isF ? "farmer" : "seller"}/${id}`}>
        {t("Public profile (what buyers see)")} →
      </Link>
    </div>
  );
}
function ReviewsPanel({ id }) {
  const { t } = useI18n();
  const { rating, count, list } = useSellerRating(id);
  return (
    <div className="dgrid">
      <Card title={t("Customer ratings")}>
        <div className="score-big">
          <b>{rating.toFixed(1)}</b>
          <Stars value={rating} size={22} />
          <small>
            {count} {t("reviews")}
          </small>
        </div>
        <Link
          className="link"
          to={`/${id[0] === "f" ? "farmer" : "seller"}/${id}`}
        >
          {t("View public profile")} →
        </Link>
      </Card>
      <Card title={t("Latest reviews")}>
        {list.slice(0, 8).map((r) => (
          <div className="review" key={r.id}>
            <header>
              <b>{r.user}</b>
              <small>
                {r.city} · {r.date}
              </small>
            </header>
            <Stars value={r.rating} />
            <p>{r.text}</p>
          </div>
        ))}
      </Card>
    </div>
  );
}

function StageChip({ order }) {
  const { lang } = useI18n();
  const now = useNow(1000);
  const st = getStage(order, now);
  return (
    <span className={`chip ${st === 6 ? "ok" : "warn"}`}>
      {lang === "hi" ? STAGES[st].hi : STAGES[st].en}
    </span>
  );
}
const ModeLine = ({ i, t }) => (
  <div className="sl-sub">
    {i.mode === "farmer" ? (
      <span className="mode-tag farm">
        🧑‍🌾 {t("Farmer-direct")} · MOQ {i.moq}
      </span>
    ) : (
      <span className="mode-tag">🏪 {t("Retailer")}</span>
    )}
    <RatingBadge id={i.mode === "farmer" ? i.farmerId : i.sellerId} />
  </div>
);
const partyId = (i) => (i.mode === "farmer" ? i.farmerId : i.sellerId);

/* ============ CUSTOMER ============ */
function Customer({ tab, onTab }) {
  const { t, lang, L } = useI18n();
  const s = useStore();
  const [sel, setSel] = useState(null);
  const [refundFor, setRefundFor] = useState(null);
  const mine = s.orders.filter((o) => o.userId === s.user.id);
  const active = mine.find((o) => o.id === sel) || mine[0];
  const subs = s.subs.filter((x) => x.userId === s.user.id);
  const spent = mine.reduce((a, o) => a + o.total, 0);
  const saved = mine.reduce((a, o) => a + o.discount, 0);
  const myMem = s.memberships.filter((m) => m.userId === s.user.id);
  const vault = vaultOf(s);
  const toReview = [
    ...new Set(
      mine.filter((o) => getStage(o) >= 6).flatMap((o) => o.items.map(partyId)),
    ),
  ];
  const nameOf = (id) =>
    (id[0] === "f"
      ? s.farmers.length
        ? s.farmers
        : FARMERS
      : s.sellers.length
        ? s.sellers
        : SELLERS
    ).find((x) => x.id === id)?.name;
  const link = (id) => `/${id[0] === "f" ? "farmer" : "seller"}/${id}`;
  if (tab === "overview")
    return (
      <>
        <div className="kpis">
          <Stat icon="📦" label={t("Orders")} value={mine.length} />
          <Stat icon="💸" label={t("Total spent")} value={inr(spent)} />
          <Stat
            icon="🎁"
            label={t("Saved with coupons")}
            value={inr(saved)}
            tone="good"
          />
          <Stat
            icon="🌿"
            label={t("Green points")}
            value={s.points}
            sub={`${s.spins} ${t("spins")}`}
          />
        </div>
        <div className="dgrid">
          <Card title={t("Live order")}>
            {active ? (
              <>
                <p className="mono">
                  {active.id} · {inr(active.total)}
                </p>
                <OrderTimeline order={active} />
              </>
            ) : (
              <Empty text={t("No orders yet")} />
            )}
          </Card>
          <Card title={t("Rate your sellers")}>
            {toReview.length ? (
              toReview.map((id) => (
                <Link className="row-link" to={link(id)} key={id}>
                  <span>
                    {id[0] === "f" ? "🧑‍🌾" : "⭐"} {nameOf(id)}{" "}
                    <RatingBadge id={id} label={false} link={false} />
                  </span>
                  <small>{t("Write a review")} →</small>
                </Link>
              ))
            ) : (
              <Empty text={t("Delivered orders can be reviewed here")} />
            )}
          </Card>
        </div>
        <Card
          title={t("Food Club Vault")}
          right={
            <button
              type="button"
              className="btn-sm sun"
              onClick={() => onTab("clubs")}
            >
              {t("Vault history & refunds")} →
            </button>
          }
        >
          <div className="row-link">
            <span>
              🏦 <b>{inr(vault.balance)}</b>{" "}
              <small className="muted">
                · {t("Credited when a club misses its deadline")}
              </small>
            </span>
            <small>
              {myMem.filter(isLive).length} {t("active clubs")}
            </small>
          </div>
        </Card>
      </>
    );
  if (tab === "orders")
    return (
      <div className="dgrid orders-grid">
        <Card title={t("Your orders")} className="olist">
          {mine.length === 0 && <Empty text={t("No orders yet")} />}
          {mine.map((o) => (
            <button
              key={o.id}
              className={`orow ${active?.id === o.id ? "on" : ""}`}
              onClick={() => setSel(o.id)}
            >
              <div>
                <b>{o.id}</b>
                <small>
                  {new Date(o.createdAt).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                  })}{" "}
                  · {o.items.length} {t("items")}
                  {o.items.some((i) => i.mode === "farmer") ? " · 🧑‍🌾" : ""}
                </small>
              </div>
              <div className="r">
                <b>{inr(o.total)}</b>
                <StageChip order={o} />
              </div>
            </button>
          ))}
        </Card>
        {active && (
          <Card title={`${t("Tracking")} · ${active.id}`}>
            <OrderTimeline order={active} />
            <div className="items">
              {active.items.map((i, k) => {
                const p = s.products.find((x) => x.id === i.pid);
                return (
                  <div key={k} className="sum-line col">
                    <div className="sl-top">
                      <span>
                        {p?.emoji} {lang === "hi" && p ? p.hi : i.name} ×{" "}
                        {i.qty}
                      </span>
                      <b>{inr(i.price * i.qty)}</b>
                    </div>
                    <ModeLine i={i} t={t} />
                  </div>
                );
              })}
              <div className="sum">
                <span>{t("Payment")}</span>
                <b>
                  {active.payment.method} ·{" "}
                  {active.payment.status === "pending"
                    ? t("Payment pending")
                    : active.payment.txn}
                </b>
              </div>
              {active.discount > 0 && (
                <div className="sum good">
                  <span>{t("Discount")}</span>
                  <b>−{inr(active.discount)}</b>
                </div>
              )}
              <div className="sum total">
                <span>{t("Total")}</span>
                <b>{inr(active.total)}</b>
              </div>
            </div>
            {getStage(active) >= 6 && (
              <div className="row-btns">
                {[...new Set(active.items.map(partyId))].map((id) => (
                  <Link key={id} className="btn-sm sun" to={link(id)}>
                    ⭐ {t("Rate")} {nameOf(id)}
                  </Link>
                ))}
              </div>
            )}
          </Card>
        )}
      </div>
    );
  if (tab === "subs")
    return (
      <Card
        title={t("My subscriptions")}
        right={
          <Link to="/subscribe" className="btn-sm sun">
            ＋ {t("New subscription")}
          </Link>
        }
      >
        {subs.length === 0 && (
          <Empty
            icon="🔁"
            text={t("No subscriptions yet — start one for daily milk & bread.")}
          />
        )}
        {subs.map((x) => (
          <div className="sub-row" key={x.id}>
            <div>
              <b>{x.id}</b>
              <span className="muted">
                {" "}
                ·{" "}
                {x.items
                  .map(
                    (i) =>
                      `${s.products.find((p) => p.id === i.pid)?.emoji}×${i.qty}`,
                  )
                  .join(" ")}{" "}
                · {x.durM} {t("mo")} · {inr(x.total)}
              </span>
            </div>
            {x.mandate && (
              <span className="mandate-chip" title={x.mandate.ref}>
                {x.mandate.revoked
                  ? t("Mandate revoked")
                  : `${x.mandate.type} · ${x.mandate.label}`}
              </span>
            )}
            <span
              className={`chip ${x.status === "active" ? "ok" : x.status === "paused" ? "warn" : "bad"}`}
            >
              {t(x.status)}
            </span>
            <div className="row-btns">
              {x.status === "active" && (
                <button
                  className="btn-sm"
                  onClick={() => s.setSubStatus(x.id, "paused")}
                >
                  {t("Pause")}
                </button>
              )}
              {x.status === "paused" && (
                <button
                  className="btn-sm"
                  onClick={() => s.setSubStatus(x.id, "active")}
                >
                  {t("Resume")}
                </button>
              )}
              {x.status !== "cancelled" && (
                <button
                  className="btn-sm danger"
                  onClick={() => s.setSubStatus(x.id, "cancelled")}
                >
                  {t("Cancel")}
                </button>
              )}
            </div>
          </div>
        ))}
      </Card>
    );
  if (tab === "rewards")
    return (
      <div className="dgrid">
        <Card
          title={t("Rewards")}
          right={
            <Link to="/rewards" className="btn-sm sun">
              {t("Play")} →
            </Link>
          }
        >
          <div className="kpis two">
            <Stat icon="🌿" label={t("Green points")} value={s.points} />
            <Stat icon="🎡" label={t("Spins")} value={s.spins} />
          </div>
        </Card>
        <Card title={t("My coupons")}>
          {s.coupons
            .filter((c) => s.myCoupons.includes(c.code))
            .map((c) => (
              <div className="row-link" key={c.code}>
                <b className="code">{c.code}</b>
                <small>{c.label[lang]}</small>
              </div>
            ))}
        </Card>
      </div>
    );
  return (
    <>
      <div className="kpis two">
        <Stat
          icon="🏦"
          label={t("Vault balance")}
          value={inr(vault.balance)}
          tone="good"
          sub={t("Credited when a club misses its deadline")}
        />
        <Stat
          icon="🤝"
          label={t("Clubs joined")}
          value={myMem.filter(isLive).length}
        />
      </div>
      <div className="dgrid">
        <Card
          title={t("My Food Clubs")}
          right={
            <Link to="/clubs" className="btn-sm sun">
              {t("Browse clubs")}
            </Link>
          }
        >
          {myMem.length === 0 && (
            <Empty icon="🤝" text={t("You have not joined any club yet.")} />
          )}
          {myMem.map((m) => {
            const c = s.clubs.find((x) => x.id === m.clubId);
            const p = c && s.products.find((x) => x.id === c.pid);
            if (!c || !p) return null;
            return (
              <div className="row-link" key={m.id}>
                <span>
                  {p.emoji} {L(c.title)}{" "}
                  <small className="muted">
                    · {inr(m.amount)} ·{" "}
                    {m.status === "active"
                      ? `${c.members}/${c.target} · ${t("Collecting")}`
                      : m.status === "confirmed"
                        ? t("Unlocked")
                        : m.status === "credited"
                          ? t("Credited to Vault")
                          : t("Refunded")}
                  </small>
                </span>
                {(m.status === "active" || m.status === "credited") && (
                  <button
                    type="button"
                    className="btn-sm"
                    onClick={() => setRefundFor(m)}
                  >
                    ↩{" "}
                    {m.status === "credited"
                      ? t("Refund to bank / method")
                      : t("Request refund")}
                  </button>
                )}
              </div>
            );
          })}
        </Card>
        <Card title={t("Vault history")}>
          {vault.history.length === 0 ? (
            <Empty icon="🏦" text={t("No Vault activity yet.")} />
          ) : (
            <div className="vault-hist">
              {vault.history.map((h) => (
                <div className="row-link" key={h.id}>
                  <span>
                    {h.note}
                    <small className="muted">
                      {" "}
                      ·{" "}
                      {new Date(h.ts).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                      })}
                    </small>
                  </span>
                  <b className={h.amount >= 0 ? "pos" : "neg"}>
                    {h.amount >= 0 ? "+" : "−"}
                    {inr(Math.abs(h.amount))}
                  </b>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
      <AnimatePresence>
        {refundFor && (
          <RefundModal
            key="refund"
            m={refundFor}
            club={s.clubs.find((c) => c.id === refundFor.clubId)}
            onClose={() => setRefundFor(null)}
            onRefund={s.refundMembership}
          />
        )}
      </AnimatePresence>
    </>
  );
}

/* ============ SELLER ============ */
function Seller({ tab }) {
  const { t, lang } = useI18n();
  const s = useStore();
  const sid = s.user.sellerId;
  const me = s.sellers.find((x) => x.id === sid) ||
    SELLERS.find((x) => x.id === sid) || {
      id: sid,
      name: s.user.name,
      city: s.user.city || "India",
      state: "",
    };
  const origin = [me.city, me.state].filter(Boolean).join(", ") || "India";
  const prods = s.products.filter((p) => p.seller === sid);
  const { rating, count } = useSellerRating(sid);
  const orders = s.orders.filter((o) =>
    o.items.some((i) => i.sellerId === sid),
  );
  const rev = orders.reduce(
    (a, o) =>
      a +
      o.items
        .filter((i) => i.sellerId === sid)
        .reduce((b, i) => b + i.price * i.qty, 0),
    0,
  );
  const [np, setNp] = useState({
    en: "",
    price: "",
    unit: "kg",
    cat: "veg",
    stock: 50,
    emoji: "",
  });
  const add = () => {
    if (np.en.trim().length < 3 || !(+np.price > 0))
      return s.notify(t("Enter a name and price"), "err");
    const p = CATS.find((c) => c.id === np.cat);
    s.addProduct({
      en: np.en,
      hi: np.en,
      cat: np.cat,
      price: +np.price,
      unit: np.unit,
      emoji: np.emoji || p.emoji,
      seller: sid,
      origin,
      tags: [],
      rating: 4.5,
      stock: Math.max(0, Math.floor(+np.stock) || 0),
      badge: "New",
      featured: false,
    });
    setNp({ ...np, en: "", price: "", emoji: "" });
    s.notify(t("Product listed"));
  };
  if (tab === "overview")
    return (
      <>
        <div className="kpis">
          <Stat icon="💰" label={t("Revenue")} value={inr(rev)} tone="good" />
          <Stat icon="📦" label={t("Orders")} value={orders.length} />
          <Stat icon="🧺" label={t("Listings")} value={prods.length} />
          <Stat
            icon="⭐"
            label={t("Rating")}
            value={rating.toFixed(1)}
            sub={`${count} ${t("reviews")}`}
          />
        </div>
        <div className="dgrid">
          <Card title={t("Revenue (last 6 months, ₹)")}>
            <LineChart
              data={[18200, 22400, 25100, 31800, 29400, 38600]}
              labels={["Jun", "Jul", "Aug", "Sep", "Oct", "Nov"]}
            />
          </Card>
          <Card title={t("Low stock alerts")}>
            {prods.filter((p) => p.stock < 50).length ? (
              prods
                .filter((p) => p.stock < 50)
                .map((p) => (
                  <div className="row-link" key={p.id}>
                    <span>
                      {p.emoji} {lang === "hi" ? p.hi : p.en}
                    </span>
                    <b className="bad-t">
                      {p.stock} {t("left")}
                    </b>
                  </div>
                ))
            ) : (
              <Empty text={t("All stocked up")} />
            )}
          </Card>
        </div>
      </>
    );
  if (tab === "products")
    return (
      <div className="dgrid">
        <Card title={t("Inventory")} className="wide">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{t("Product")}</th>
                  <th>{t("Price (₹)")}</th>
                  <th>{t("Stock")}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {prods.map((p) => (
                  <tr key={p.id}>
                    <td>
                      {p.emoji} {lang === "hi" ? p.hi : p.en}
                      <small className="muted"> / {p.unit}</small>
                    </td>
                    <td>
                      <input
                        className="mini"
                        type="number"
                        value={p.price}
                        onChange={(e) => s.setPrice(p.id, +e.target.value)}
                      />
                    </td>
                    <td>
                      <div className="qty">
                        <button onClick={() => s.setStock(p.id, p.stock - 10)}>
                          −
                        </button>
                        <span>{p.stock}</span>
                        <button onClick={() => s.setStock(p.id, p.stock + 10)}>
                          +
                        </button>
                      </div>
                    </td>
                    <td>
                      <button
                        className="btn-sm danger"
                        onClick={() => s.removeProduct(p.id)}
                      >
                        {t("Delist")}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <Card title={t("Add a listing")}>
          <div className="form-grid">
            <label>
              {t("Name")}
              <input
                value={np.en}
                onChange={(e) => setNp({ ...np, en: e.target.value })}
                placeholder="e.g. Organic Jaggery"
              />
            </label>
            <label>
              {t("Price (₹)")}
              <input
                type="number"
                value={np.price}
                onChange={(e) => setNp({ ...np, price: e.target.value })}
              />
            </label>
            <label>
              {t("Unit")}
              <select
                value={np.unit}
                onChange={(e) => setNp({ ...np, unit: e.target.value })}
              >
                {["kg", "500 g", "litre", "dozen", "pc", "bunch"].map((u) => (
                  <option key={u}>{u}</option>
                ))}
              </select>
            </label>
            <label>
              {t("Category")}
              <select
                value={np.cat}
                onChange={(e) => setNp({ ...np, cat: e.target.value })}
              >
                {CATS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.en}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t("Stock")}
              <input
                type="number"
                value={np.stock}
                onChange={(e) => setNp({ ...np, stock: e.target.value })}
              />
            </label>
          </div>
          <p className="muted small" style={{ marginTop: 14 }}>
            {t("Cover image")}:{" "}
            <b style={{ fontSize: "1.6rem" }}>
              {np.emoji || CATS.find((c) => c.id === np.cat)?.emoji}
            </b>{" "}
            {!np.emoji && (
              <span>({t("default for category — pick one below")})</span>
            )}
          </p>
          <div className="gal" data-lenis-prevent>
            {GALLERY.map((grp) => (
              <div key={grp.g}>
                <small className="muted">{grp.g}</small>
                <div className="gal-row">
                  {grp.items.map((e) => (
                    <button
                      type="button"
                      key={e}
                      className={np.emoji === e ? "on" : ""}
                      aria-pressed={np.emoji === e}
                      onClick={() =>
                        setNp({ ...np, emoji: np.emoji === e ? "" : e })
                      }
                    >
                      {e}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <button className="btn btn-dark" onClick={add}>
            <span className="btn-fill" />
            <span className="btn-txt">{t("List product")}</span>
          </button>
        </Card>
      </div>
    );
  if (tab === "orders")
    return (
      <Card title={t("Orders for your products")}>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{t("Order")}</th>
                <th>{t("Items")}</th>
                <th>{t("City")}</th>
                <th>{t("Status")}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td>
                    <b>{o.id}</b>
                  </td>
                  <td>
                    {o.items
                      .filter((i) => i.sellerId === sid)
                      .map((i) => `${i.name} ×${i.qty}`)
                      .join(", ")}
                  </td>
                  <td>{o.city}</td>
                  <td>
                    <StageChip order={o} />
                  </td>
                  <td>
                    {getStage(o) < 6 && (
                      <button
                        className="btn-sm"
                        onClick={() => s.advanceOrder(o.id)}
                      >
                        {t("Advance stage")}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    );
  return <ReviewsPanel id={sid} />;
}

/* ============ FARMER ============ */
function OfferRow({ p, o, lang, t, onSave, onDelete }) {
  const [d, setD] = useState({
    price: String(o.price),
    moq: String(o.moq),
    stock: String(o.stock ?? 0),
  });
  const [confirmDel, setConfirmDel] = useState(false);
  const dirty =
    Number(d.price) !== o.price ||
    Number(d.moq) !== o.moq ||
    Number(d.stock) !== (o.stock ?? 0);
  const commit = async () => {
    const price = Number(d.price);
    const moq = parseInt(d.moq, 10);
    const stock = parseInt(d.stock, 10);
    if (!(price > 0) || !(moq >= 1) || !(stock >= 0)) return;
    const r = await onSave(p.id, { price, moq, stock });
    if (r?.ok !== false) useStore.getState().notify(t("Offer updated"));
  };
  return (
    <tr>
      <td>
        {p.emoji} {lang === "hi" ? p.hi : p.en}
        <small className="muted"> / {p.unit}</small>
      </td>
      <td>{inr(p.price)}</td>
      <td>
        <input
          className="mini"
          type="number"
          min="1"
          value={d.price}
          onChange={(e) => setD({ ...d, price: e.target.value })}
          onBlur={commit}
        />
      </td>
      <td>
        <input
          className="mini"
          type="number"
          min="1"
          value={d.moq}
          onChange={(e) => setD({ ...d, moq: e.target.value })}
          onBlur={commit}
        />
      </td>
      <td>
        <input
          className="mini"
          type="number"
          min="0"
          value={d.stock}
          onChange={(e) => setD({ ...d, stock: e.target.value })}
          onBlur={commit}
        />
      </td>
      <td className="row-btns">
        {dirty && (
          <button type="button" className="btn-sm" onClick={commit}>
            {t("Save")}
          </button>
        )}
        <button
          type="button"
          className={`btn-sm ${o.active ? "sun" : ""}`}
          onClick={async () => {
            const r = await onSave(p.id, { active: !o.active });
            if (r?.ok !== false)
              useStore
                .getState()
                .notify(o.active ? t("Offer paused") : t("Offer live"));
          }}
        >
          {o.active ? t("Live") : t("Paused")}
        </button>
        {confirmDel ? (
          <>
            <button
              type="button"
              className="btn-sm danger"
              onClick={async () => {
                const r = await onDelete(p.id);
                if (r?.ok !== false)
                  useStore.getState().notify(t("Direct-sale offer deleted"));
                setConfirmDel(false);
              }}
            >
              {t("Confirm delete")}
            </button>
            <button
              type="button"
              className="btn-sm"
              onClick={() => setConfirmDel(false)}
            >
              {t("Cancel")}
            </button>
          </>
        ) : (
          <button
            type="button"
            className="btn-sm danger"
            onClick={() => setConfirmDel(true)}
          >
            🗑 {t("Delete")}
          </button>
        )}
      </td>
    </tr>
  );
}

function Farmer({ tab }) {
  const { t, lang } = useI18n();
  const s = useStore();
  const me = s.farmers.find((f) => f.id === s.user.farmerId) ||
    FARMERS.find((f) => f.id === s.user.farmerId) || {
      id: s.user.farmerId,
      name: s.user.name,
      village: s.user.city || "India",
      state: "",
    };
  const defaultLoc =
    [me.village, me.state].filter(Boolean).join(", ") || "India";
  const [h, setH] = useState({
    crop: "",
    qty: "",
    price: "",
    loc: defaultLoc,
    status: "Ready",
  });
  const unclaimed = s.products.filter((p) => !s.offers[p.id]);
  const [newOffer, setNewOffer] = useState({
    pid: unclaimed[0]?.id || "",
    price: "",
    moq: 10,
    stock: 100,
    days: "3–5",
  });
  const [fp, setFp] = useState({
    en: "",
    cat: "veg",
    price: "",
    unit: "kg",
    moq: 10,
    stock: 100,
    days: "3–5",
    emoji: "",
    organicConfirmed: false,
  });
  const [offerMode, setOfferMode] = useState(
    unclaimed.length ? "catalog" : "new",
  );
  const farmCats = CATS.filter((c) => c.id !== "bakery");
  const allProduce = Object.values(FARM_PRODUCE).flat();

  const pend = s.requests.filter((r) => r.status === "pending");
  const acc = s.requests.filter((r) =>
    ["accepted", "dispatched", "completed"].includes(r.status),
  );
  const myOffers = s.products.filter((p) => s.offers[p.id]?.fid === me.id);
  const direct = s.orders.filter((o) =>
    o.items.some((i) => i.farmerId === me.id),
  );
  const { rating, count } = useSellerRating(me.id);
  const netEarned = s.settlements.reduce((a, x) => a + x.net, 0);

  const add = async () => {
    if (h.crop.trim().length < 2 || !(+h.qty > 0) || !(+h.price > 0))
      return s.notify(t("Fill crop, quantity and price"), "err");
    await s.addHarvest({ ...h, qty: +h.qty, price: +h.price });
    setH({ ...h, crop: "", qty: "", price: "" });
    s.notify(t("Harvest listed for buyers"));
  };
  const createDirectOffer = async () => {
    const pid = newOffer.pid || unclaimed[0]?.id;
    if (!pid || !(+newOffer.price > 0) || !(+newOffer.moq >= 1))
      return s.notify(t("Select a product and enter price & MOQ"), "err");
    const r = await s.setOffer(pid, {
      price: +newOffer.price,
      moq: Math.floor(+newOffer.moq),
      stock: Math.max(0, Math.floor(+newOffer.stock || 0)),
      days: newOffer.days || "3–5",
      active: true,
    });
    if (r?.ok !== false) {
      setNewOffer({ pid: "", price: "", moq: 10, stock: 100, days: "3–5" });
      s.notify(t("Direct-sale offer is now live in the shop!"));
    }
  };
  const createFarmerProduct = async () => {
    if (
      fp.en.trim().length < 3 ||
      !(+fp.price > 0) ||
      !(+fp.moq >= 1) ||
      !(+fp.stock >= 1)
    )
      return s.notify(t("Enter name, price, MOQ and available stock"), "err");
    if (!fp.organicConfirmed)
      return s.notify(
        t(
          "Please confirm your produce is organically grown without synthetic chemicals",
        ),
        "err",
      );
    const catEmoji = CATS.find((c) => c.id === fp.cat)?.emoji;
    const r = await s.addFarmerProduct({
      en: fp.en.trim(),
      hi: fp.en.trim(),
      cat: fp.cat,
      price: +fp.price,
      unit: fp.unit,
      emoji: fp.emoji || catEmoji,
      moq: Math.floor(+fp.moq),
      stock: Math.floor(+fp.stock),
      days: fp.days || "3–5",
      origin: defaultLoc,
      organicConfirmed: true,
    });
    if (r?.ok !== false) {
      setFp({
        en: "",
        cat: "veg",
        price: "",
        unit: "kg",
        moq: 10,
        stock: 100,
        days: "3–5",
        emoji: "",
        organicConfirmed: false,
      });
      s.notify(t("Farm product published directly to the Shop!"));
    }
  };

  const mineQty = (o) => o.items.filter((i) => i.farmerId === me.id);
  const nextStageLabel = (st) =>
    STAGES[st + 1]
      ? `${t("Mark")}: ${lang === "hi" ? STAGES[st + 1].hi : STAGES[st + 1].en}`
      : t("Advance stage");

  if (tab === "overview")
    return (
      <>
        <div className="kpis">
          <Stat
            icon="🌾"
            label={t("Listed harvest")}
            value={`${s.harvests.reduce((a, x) => a + x.qty, 0).toLocaleString("en-IN")} kg`}
          />
          <Stat
            icon="🚜"
            label={t("Direct customer orders")}
            value={direct.length}
            tone="good"
          />
          <Stat
            icon="💰"
            label={t("Net settled earnings")}
            value={inr(netEarned)}
            sub={t("After 8% platform fee")}
            tone="good"
          />
          <Stat
            icon="🤝"
            label={t("Wholesale requests")}
            value={pend.length}
            tone="warn"
          />
          <Stat
            icon="⭐"
            label={t("Rating")}
            value={rating.toFixed(1)}
            sub={`${count} ${t("reviews")}`}
          />
        </div>
        <div className="dgrid">
          <Card title={t("Recent settlements (8% fee)")}>
            {s.settlements.length === 0 ? (
              <Empty
                icon="💰"
                text={t(
                  "Delivered direct orders appear here with your net payout.",
                )}
              />
            ) : (
              s.settlements.slice(0, 8).map((x) => (
                <div className="row-link" key={x.id}>
                  <span>
                    <b>{x.order_id}</b> · {x.name} ×{x.qty}
                    <small className="muted">
                      {" "}
                      · {t("Gross")} {inr(x.gross)} − {inr(x.commission)}
                    </small>
                  </span>
                  <span>
                    <b>{inr(x.net)}</b>{" "}
                    <span
                      className={`chip ${x.status === "PAID" ? "ok" : "warn"}`}
                    >
                      {x.status}
                    </span>
                  </span>
                </div>
              ))
            )}
          </Card>
          <Card title={t("Mandi reference prices (₹ / quintal)")}>
            <div className="mandi">
              {MANDI.map((m) => (
                <div key={m.crop}>
                  <span>{m.crop}</span>
                  <b>{inr(m.price)}</b>
                  <em className={m.ch >= 0 ? "up" : "down"}>
                    {m.ch >= 0 ? "▲" : "▼"} {Math.abs(m.ch)}%
                  </em>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </>
    );

  if (tab === "crops")
    return (
      <div className="dgrid">
        <Card title={t("Direct-sale offers (with MOQ)")} className="wide">
          <p className="muted small">
            {t(
              "Customers can buy these straight from you in the Shop. Adjust price, MOQ, available stock, pause, or delete anytime.",
            )}
          </p>
          {myOffers.length === 0 ? (
            <Empty
              icon="📦"
              text={t(
                "You have no live direct offers yet — add one below to start selling to customers.",
              )}
            />
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>{t("Product")}</th>
                    <th>{t("Retail price")}</th>
                    <th>{t("Your price (₹)")}</th>
                    <th>{t("MOQ")}</th>
                    <th>{t("Stock")}</th>
                    <th>{t("Actions")}</th>
                  </tr>
                </thead>
                <tbody>
                  {myOffers.map((p) => (
                    <OfferRow
                      key={`${p.id}-${s.offers[p.id].price}-${s.offers[p.id].moq}-${s.offers[p.id].stock}`}
                      p={p}
                      o={s.offers[p.id]}
                      lang={lang}
                      t={t}
                      onSave={s.setOffer}
                      onDelete={s.deleteOffer}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card title={t("Start selling directly in Shop")} className="wide">
          <div className="seg" style={{ marginBottom: 16 }}>
            <button
              type="button"
              className={offerMode === "new" ? "on" : ""}
              onClick={() => setOfferMode("new")}
            >
              {t("List new farm product")}
            </button>
            <button
              type="button"
              className={offerMode === "catalog" ? "on" : ""}
              disabled={!unclaimed.length}
              onClick={() => setOfferMode("catalog")}
            >
              {t("Add offer to existing product")} ({unclaimed.length})
            </button>
          </div>
          {offerMode === "new" ? (
            <>
              <div className="form-grid">
                <label>
                  {t("Produce name (organic crop)")}
                  <input
                    list="farm-produce-cat"
                    value={fp.en}
                    onChange={(e) => setFp({ ...fp, en: e.target.value })}
                    placeholder="e.g. Organic Brinjal (Baingan)"
                  />
                  <datalist id="farm-produce-cat">
                    {(FARM_PRODUCE[fp.cat] || []).map((x) => (
                      <option key={x} value={x} />
                    ))}
                  </datalist>
                </label>
                <label>
                  {t("Category")}
                  <select
                    value={fp.cat}
                    onChange={(e) => setFp({ ...fp, cat: e.target.value })}
                  >
                    {farmCats.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.en}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  {t("Farm price (₹)")}
                  <input
                    type="number"
                    min="1"
                    value={fp.price}
                    onChange={(e) => setFp({ ...fp, price: e.target.value })}
                    placeholder="e.g. 40"
                  />
                </label>
                <label>
                  {t("Unit")}
                  <select
                    value={fp.unit}
                    onChange={(e) => setFp({ ...fp, unit: e.target.value })}
                  >
                    {[
                      "kg",
                      "500 g",
                      "250 g",
                      "100 g",
                      "litre",
                      "dozen",
                      "pc",
                      "bunch",
                      "quintal",
                    ].map((u) => (
                      <option key={u}>{u}</option>
                    ))}
                  </select>
                </label>
                <label>
                  {t("MOQ (min order)")}
                  <input
                    type="number"
                    min="1"
                    value={fp.moq}
                    onChange={(e) => setFp({ ...fp, moq: e.target.value })}
                  />
                </label>
                <label>
                  {t("Available stock")}
                  <input
                    type="number"
                    min="1"
                    value={fp.stock}
                    onChange={(e) => setFp({ ...fp, stock: e.target.value })}
                  />
                </label>
              </div>
              <label
                className="ap-consent"
                style={{
                  display: "flex",
                  gap: 10,
                  alignItems: "center",
                  margin: "10px 0 14px",
                  fontSize: ".9rem",
                }}
              >
                <input
                  type="checkbox"
                  style={{ width: "auto" }}
                  checked={fp.organicConfirmed}
                  onChange={(e) =>
                    setFp({ ...fp, organicConfirmed: e.target.checked })
                  }
                />
                <span>
                  {t(
                    "I confirm this produce is 100% organically grown without synthetic pesticides or chemical fertilisers.",
                  )}
                </span>
              </label>
              <p className="muted small" style={{ marginTop: 10 }}>
                {t("Cover image")}:{" "}
                <b style={{ fontSize: "1.6rem" }}>
                  {fp.emoji || CATS.find((c) => c.id === fp.cat)?.emoji}
                </b>
              </p>
              <div className="gal" data-lenis-prevent>
                {GALLERY.map((grp) => (
                  <div key={grp.g}>
                    <small className="muted">{grp.g}</small>
                    <div className="gal-row">
                      {grp.items.map((e) => (
                        <button
                          type="button"
                          key={e}
                          className={fp.emoji === e ? "on" : ""}
                          aria-pressed={fp.emoji === e}
                          onClick={() =>
                            setFp({ ...fp, emoji: fp.emoji === e ? "" : e })
                          }
                        >
                          {e}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              <button
                type="button"
                className="btn btn-dark"
                onClick={createFarmerProduct}
              >
                <span className="btn-fill" />
                <span className="btn-txt">
                  {t("Publish farm product to Shop")}
                </span>
              </button>
            </>
          ) : (
            <>
              <div className="form-grid">
                <label className="span2">
                  {t("Catalog product")}
                  <select
                    value={newOffer.pid || unclaimed[0]?.id || ""}
                    onChange={(e) =>
                      setNewOffer({ ...newOffer, pid: e.target.value })
                    }
                  >
                    {unclaimed.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.emoji} {lang === "hi" ? p.hi : p.en} ({t("Retail")}:{" "}
                        {inr(p.price)} / {p.unit})
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  {t("Your farm price (₹)")}
                  <input
                    type="number"
                    min="1"
                    value={newOffer.price}
                    onChange={(e) =>
                      setNewOffer({ ...newOffer, price: e.target.value })
                    }
                    placeholder="e.g. 38"
                  />
                </label>
                <label>
                  {t("MOQ")}
                  <input
                    type="number"
                    min="1"
                    value={newOffer.moq}
                    onChange={(e) =>
                      setNewOffer({ ...newOffer, moq: e.target.value })
                    }
                  />
                </label>
                <label>
                  {t("Available stock")}
                  <input
                    type="number"
                    min="0"
                    value={newOffer.stock}
                    onChange={(e) =>
                      setNewOffer({ ...newOffer, stock: e.target.value })
                    }
                  />
                </label>
                <label>
                  {t("Dispatch time (days)")}
                  <input
                    value={newOffer.days}
                    onChange={(e) =>
                      setNewOffer({ ...newOffer, days: e.target.value })
                    }
                    placeholder="3–5"
                  />
                </label>
              </div>
              <button
                type="button"
                className="btn btn-dark"
                onClick={createDirectOffer}
              >
                <span className="btn-fill" />
                <span className="btn-txt">{t("Publish direct offer")}</span>
              </button>
            </>
          )}
        </Card>

        <Card title={t("My harvests")} className="wide">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{t("Crop")}</th>
                  <th>{t("Location")}</th>
                  <th>{t("Quantity")}</th>
                  <th>{t("Price / kg")}</th>
                  <th>{t("Status")}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {s.harvests.map((x) => (
                  <tr key={x.id}>
                    <td>
                      <b>{x.crop}</b>
                    </td>
                    <td>
                      <small className="muted">{x.loc || defaultLoc}</small>
                    </td>
                    <td>{x.qty.toLocaleString("en-IN")} kg</td>
                    <td>{inr(x.price)}</td>
                    <td>
                      <select
                        style={{ minWidth: 128, padding: "6px 10px" }}
                        value={x.status}
                        onChange={(e) =>
                          s.updateHarvest(x.id, { status: e.target.value })
                        }
                      >
                        <option>Ready</option>
                        <option>Harvesting</option>
                        <option>Growing</option>
                        <option>Sold Out</option>
                      </select>
                    </td>
                    <td>
                      <button
                        className="btn-sm danger"
                        onClick={() => s.deleteHarvest(x.id)}
                      >
                        {t("Remove")}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <Card title={t("List a new harvest")}>
          <div className="form-grid">
            <label>
              {t("Crop (organic produce)")}
              <input
                list="farm-produce-all"
                value={h.crop}
                onChange={(e) => setH({ ...h, crop: e.target.value })}
                placeholder="e.g. Basmati Paddy"
              />
              <datalist id="farm-produce-all">
                {allProduce.map((x) => (
                  <option key={x} value={x} />
                ))}
              </datalist>
            </label>
            <label>
              {t("Quantity (kg)")}
              <input
                type="number"
                value={h.qty}
                onChange={(e) => setH({ ...h, qty: e.target.value })}
              />
            </label>
            <label>
              {t("Price / kg (₹)")}
              <input
                type="number"
                value={h.price}
                onChange={(e) => setH({ ...h, price: e.target.value })}
              />
            </label>
            <label>
              {t("Status")}
              <select
                value={h.status}
                onChange={(e) => setH({ ...h, status: e.target.value })}
              >
                <option>Ready</option>
                <option>Harvesting</option>
                <option>Growing</option>
              </select>
            </label>
            <label className="span2">
              {t("Harvest location")}
              <input
                value={h.loc}
                onChange={(e) => setH({ ...h, loc: e.target.value })}
                placeholder="e.g. Phagwara, Punjab"
              />
            </label>
          </div>
          <LocationPicker
            label={t("Pick harvest location on map")}
            onSelect={(loc) =>
              setH((x) => ({
                ...x,
                loc: `${loc.locality || loc.city}, ${loc.state}`,
              }))
            }
          />
          <button className="btn btn-dark" onClick={add}>
            <span className="btn-fill" />
            <span className="btn-txt">{t("Publish harvest")}</span>
          </button>
        </Card>
      </div>
    );

  if (tab === "buyers")
    return (
      <Card title={t("Wholesale requests")}>
        {s.requests.length === 0 && (
          <Empty
            text={t(
              "No wholesale requests yet — buyers and sellers can send quotes from your public farmer profile.",
            )}
          />
        )}
        {s.requests.map((r) => (
          <div className="req" key={r.id}>
            <div>
              <b>{r.buyer}</b>
              <small className="muted"> · {r.city}</small>
              <p>
                {r.crop} · {r.qty} kg · {t("offer")} <b>{inr(r.offer)}/kg</b> ={" "}
                {inr(r.offer * r.qty)}
              </p>
            </div>
            {r.status === "pending" ? (
              <div className="row-btns">
                <button
                  className="btn-sm sun"
                  onClick={() => {
                    s.respondRequest(r.id, "accepted");
                    s.notify(t("Request accepted"));
                  }}
                >
                  {t("Accept")}
                </button>
                <button
                  className="btn-sm danger"
                  onClick={() => s.respondRequest(r.id, "declined")}
                >
                  {t("Decline")}
                </button>
              </div>
            ) : r.status === "accepted" ? (
              <div className="row-btns">
                <span className="chip ok">{t("accepted")}</span>
                <button
                  className="btn-sm"
                  onClick={() => {
                    s.respondRequest(r.id, "dispatched");
                    s.notify(t("Marked dispatched"));
                  }}
                >
                  {t("Mark dispatched")}
                </button>
              </div>
            ) : r.status === "dispatched" ? (
              <div className="row-btns">
                <span className="chip warn">{t("dispatched")}</span>
                <button
                  className="btn-sm sun"
                  onClick={() => {
                    s.respondRequest(r.id, "completed");
                    s.notify(t("Wholesale order completed"));
                  }}
                >
                  {t("Mark completed")}
                </button>
              </div>
            ) : (
              <span
                className={`chip ${r.status === "completed" ? "ok" : "bad"}`}
              >
                {t(r.status)}
              </span>
            )}
          </div>
        ))}
      </Card>
    );

  if (tab === "orders")
    return (
      <>
        <Card title={t("Direct orders from customers")}>
          {direct.length === 0 && (
            <Empty
              text={t(
                "No direct orders yet — customers buy from you via the Farmer-direct mode.",
              )}
            />
          )}
          <div className="table-wrap">
            {direct.length > 0 && (
              <table>
                <thead>
                  <tr>
                    <th>{t("Order")}</th>
                    <th>{t("Buyer & Delivery")}</th>
                    <th>{t("Items (MOQ)")}</th>
                    <th>{t("Payment")}</th>
                    <th>{t("Status")}</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {direct.map((o) => (
                    <tr key={o.id}>
                      <td>
                        <b>{o.id}</b>
                        <small className="muted" style={{ display: "block" }}>
                          {new Date(o.createdAt).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                          })}
                        </small>
                      </td>
                      <td>
                        <b>{o.address?.name || t("Customer")}</b>
                        {o.address?.phone && (
                          <small className="muted"> · {o.address.phone}</small>
                        )}
                        <small className="muted" style={{ display: "block" }}>
                          {[
                            o.address?.line,
                            o.city,
                            o.address?.state,
                            o.address?.pin,
                          ]
                            .filter(Boolean)
                            .join(", ")}
                        </small>
                      </td>
                      <td>
                        {mineQty(o)
                          .map((i) => `${i.name} × ${i.qty} (MOQ ${i.moq})`)
                          .join(", ")}
                        <small className="muted" style={{ display: "block" }}>
                          {inr(
                            mineQty(o).reduce((a, i) => a + i.price * i.qty, 0),
                          )}
                        </small>
                      </td>
                      <td>
                        <span
                          className={`chip ${o.payment?.status === "paid" ? "ok" : "warn"}`}
                        >
                          {o.payment?.method} · {o.payment?.status}
                        </span>
                      </td>
                      <td>
                        <StageChip order={o} />
                      </td>
                      <td>
                        {getStage(o) < 6 && (
                          <button
                            className="btn-sm"
                            onClick={() => s.advanceOrder(o.id)}
                          >
                            {nextStageLabel(getStage(o))}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </Card>
        <Card title={t("Accepted wholesale orders")}>
          {acc.length === 0 && (
            <Empty
              text={t("Accept a buyer request to track fulfillment here.")}
            />
          )}
          {acc.map((r) => (
            <div className="row-link" key={r.id}>
              <span>
                <b>{r.buyer}</b>{" "}
                <small className="muted">
                  ({r.city}) · {r.crop} · {r.qty} kg · {inr(r.offer * r.qty)}
                </small>
              </span>
              <span
                className={`chip ${r.status === "completed" || r.status === "accepted" ? "ok" : "warn"}`}
              >
                {t(r.status)}
              </span>
            </div>
          ))}
        </Card>
      </>
    );

  return <ReviewsPanel id={me.id} />;
}

/* ============ ADMIN ============ */
function Admin({ tab }) {
  const { t, lang } = useI18n();
  const s = useStore();
  const [f, setF] = useState({
    code: "",
    type: "percent",
    value: 10,
    min: 499,
    max: 200,
    usageLimit: "",
    perUserLimit: "1",
    expiresAt: "",
    ownerEmail: "",
  });
  const [allotTarget, setAllotTarget] = useState(null);
  const [allotEmail, setAllotEmail] = useState("");
  const [confirmDelCode, setConfirmDelCode] = useState(null);
  const [role, setRole] = useState("all");
  const gmv = s.orders.reduce((a, o) => a + o.total, 0);
  const catRev = useMemo(
    () =>
      CATS.map((c, i) => ({
        l: lang === "hi" ? c.hi : c.en,
        v:
          s.orders
            .flatMap((o) => o.items)
            .filter((i) => s.products.find((p) => p.id === i.pid)?.cat === c.id)
            .reduce((a, i) => a + i.price * i.qty, 0) +
          300 +
          i * 40,
        c: [
          "#2F6B45",
          "#F2A93B",
          "#D9482B",
          "#8DBE6E",
          "#C48A52",
          "#4B1F6F",
          "#7FB2C9",
          "#CFA06A",
        ][i],
      })),
    [s.orders, s.products, lang],
  );
  const create = async () => {
    const code = f.code.trim().toUpperCase();
    if (!/^[A-Z0-9_-]{3,24}$/.test(code) || s.coupons.some((c) => c.code === code))
      return s.notify(t("Enter a unique code (3–24 letters/numbers)"), "err");
    if (f.type !== "ship" && !(Number(f.value) > 0))
      return s.notify(t("Discount value must be greater than 0"), "err");
    if (f.type === "percent" && Number(f.value) > 100)
      return s.notify(t("Percentage must be 100 or less"), "err");
    const uLim = f.usageLimit === "" ? undefined : Math.floor(Number(f.usageLimit));
    if (uLim !== undefined && !(uLim >= 1))
      return s.notify(t("Usage limit must be at least 1"), "err");
    const pLim = f.perUserLimit === "" ? 1 : Math.floor(Number(f.perUserLimit));
    if (pLim < 0)
      return s.notify(t("Per-user limit must be 0 (unlimited) or more"), "err");
    const r = await s.createCoupon({
      code,
      type: f.type,
      value: f.type === "ship" ? 0 : +f.value,
      min: Math.max(0, +f.min || 0),
      max: f.type === "percent" ? Math.max(0, +f.max || 0) : 0,
      usageLimit: uLim,
      perUserLimit: pLim,
      expiresAt: f.expiresAt ? new Date(f.expiresAt).toISOString() : undefined,
      ownerEmail: f.ownerEmail.trim() || undefined,
      label: {
        en:
          f.type === "percent"
            ? `${f.value}% off${+f.min > 0 ? ` (min ₹${f.min})` : ""}${+f.max > 0 ? ` · up to ₹${f.max}` : ""}`
            : f.type === "flat"
              ? `₹${f.value} off${+f.min > 0 ? ` (min ₹${f.min})` : ""}`
              : `Free delivery${+f.min > 0 ? ` (min ₹${f.min})` : ""}`,
        hi:
          f.type === "percent"
            ? `${f.value}% छूट${+f.min > 0 ? ` (न्यूनतम ₹${f.min})` : ""}`
            : f.type === "flat"
              ? `₹${f.value} की छूट${+f.min > 0 ? ` (न्यूनतम ₹${f.min})` : ""}`
              : "मुफ़्त डिलीवरी",
      },
    });
    if (r?.ok !== false) {
      setF({ ...f, code: "", usageLimit: "", expiresAt: "", ownerEmail: "" });
      s.notify(t("Coupon created"));
    }
  };
  if (tab === "overview")
    return (
      <>
        <div className="kpis">
          <Stat
            icon="💰"
            label={t("Gross sales")}
            value={inr(gmv)}
            tone="good"
          />
          <Stat icon="📦" label={t("Orders")} value={s.orders.length} />
          <Stat icon="👥" label={t("Users")} value={s.users.length} />
          <Stat icon="🏪" label={t("Active sellers")} value={SELLERS.length} />
        </div>
        <div className="dgrid">
          <Card title={t("Sales trend (₹)")}>
            <LineChart
              data={[84000, 96500, 110200, 128900, 141300, 168700]}
              labels={["Jun", "Jul", "Aug", "Sep", "Oct", "Nov"]}
            />
          </Card>
          <Card title={t("Sales by category")}>
            <Donut parts={catRev} />
          </Card>
        </div>
        <Card title={t("Plastic avoided")}>
          <EcoCounter />
        </Card>
      </>
    );
  if (tab === "users")
    return (
      <Card
        title={t("Users")}
        right={
          <select value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="all">{t("All roles")}</option>
            {["customer", "seller", "farmer"].map((r) => (
              <option key={r} value={r}>
                {t(r)}
              </option>
            ))}
          </select>
        }
      >
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{t("Name")}</th>
                <th>{t("Role")}</th>
                <th>{t("City")}</th>
                <th>{t("Status")}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {s.users
                .filter((u) => role === "all" || u.role === role)
                .map((u) => (
                  <tr key={u.id}>
                    <td>
                      <b>{u.name}</b>
                      <small className="muted"> {u.email}</small>
                    </td>
                    <td>{t(u.role)}</td>
                    <td>{u.city}</td>
                    <td>
                      <span
                        className={`chip ${u.deleted ? "bad" : u.status === "active" ? "ok" : u.status === "pending" ? "warn" : "bad"}`}
                      >
                        {u.deleted ? t("deleted") : t(u.status)}
                      </span>
                    </td>
                    <td className="row-btns">
                      {!u.deleted && u.status === "pending" && (
                        <button
                          className="btn-sm sun"
                          onClick={() => s.setUserStatus(u.id, "active")}
                        >
                          {t("Approve")}
                        </button>
                      )}
                      {!u.deleted && u.status === "active" && (
                        <button
                          className="btn-sm danger"
                          onClick={() => s.setUserStatus(u.id, "suspended")}
                        >
                          {t("Suspend")}
                        </button>
                      )}
                      {!u.deleted && u.status === "suspended" && (
                        <button
                          className="btn-sm"
                          onClick={() => s.setUserStatus(u.id, "active")}
                        >
                          {t("Restore")}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </Card>
    );
  if (tab === "catalog")
    return (
      <div className="dgrid">
        <Card title={t("Sellers")}>
          {SELLERS.map((x) => (
            <div className="row-link" key={x.id}>
              <span>
                🏪 <b>{x.name}</b>{" "}
                <small className="muted">
                  {x.city}, {x.state}
                </small>
              </span>
              <b>{x.rating} ★</b>
            </div>
          ))}
        </Card>
        <Card title={t("Products")}>
          <div className="scroll-box" data-lenis-prevent>
            {s.products.map((p) => (
              <div className="row-link" key={p.id}>
                <span>
                  {p.emoji} {lang === "hi" ? p.hi : p.en}
                </span>
                <div className="row-btns">
                  <button
                    className={`btn-sm ${p.featured ? "sun" : ""}`}
                    onClick={() => s.toggleFeatured(p.id)}
                  >
                    {p.featured ? "★" : "☆"} {t("Feature")}
                  </button>
                  <button
                    className="btn-sm danger"
                    onClick={() => s.removeProduct(p.id)}
                  >
                    {t("Remove")}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    );
  if (tab === "orders")
    return (
      <Card title={t("All orders")}>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{t("Order")}</th>
                <th>{t("Customer")}</th>
                <th>{t("City")}</th>
                <th>{t("Total")}</th>
                <th>{t("Status")}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {s.orders.map((o) => (
                <tr key={o.id}>
                  <td>
                    <b>{o.id}</b>
                  </td>
                  <td>
                    {(() => {
                      const u = s.users.find((x) => x.id === o.userId);
                      const nm = o.customerName || u?.name || o.address?.name || t("Customer");
                      const del = o.customerDeleted || u?.deleted;
                      return (
                        <>
                          {nm}
                          {del && <small className="muted"> ({t("deleted")})</small>}
                        </>
                      );
                    })()}
                  </td>
                  <td>{o.city}</td>
                  <td>{inr(o.total)}</td>
                  <td>
                    <StageChip order={o} />
                  </td>
                  <td>
                    {getStage(o) < 6 && (
                      <button
                        className="btn-sm"
                        onClick={() => s.advanceOrder(o.id)}
                      >
                        {t("Advance")}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    );
  if (tab === "coupons") {
    const customers = s.users.filter((u) => u.role === "customer" && u.status === "active");
    const submitAllot = async (e) => {
      e.preventDefault();
      if (!allotTarget || !allotEmail.trim()) return;
      const r = await s.allotCoupon(allotTarget, allotEmail.trim());
      if (r?.ok !== false) {
        s.notify(t("Allotted personal coupon to {name}", { name: r.recipient || allotEmail.trim() }));
        setAllotTarget(null);
        setAllotEmail("");
      }
    };
    return (
      <div className="dgrid">
        <Card title={t("Generate coupon")} className="wide">
          <div className="form-grid cols3">
            <label>
              {t("Code")}
              <input
                value={f.code}
                onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase() })}
                placeholder="HARVEST15"
              />
            </label>
            <label>
              {t("Type")}
              <select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}>
                <option value="percent">{t("Percentage")}</option>
                <option value="flat">{t("Fixed amount")}</option>
                <option value="ship">{t("Free delivery")}</option>
              </select>
            </label>
            {f.type !== "ship" && (
              <label>
                {t("Value")}
                <input type="number" min="1" value={f.value} onChange={(e) => setF({ ...f, value: e.target.value })} />
              </label>
            )}
            <label>
              {t("Min order (₹)")}
              <input type="number" min="0" value={f.min} onChange={(e) => setF({ ...f, min: e.target.value })} />
            </label>
            {f.type === "percent" && (
              <label>
                {t("Max discount (₹)")}
                <input type="number" min="0" value={f.max} onChange={(e) => setF({ ...f, max: e.target.value })} />
              </label>
            )}
            <label>
              {t("Total usage limit (optional)")}
              <input
                type="number"
                min="1"
                value={f.usageLimit}
                onChange={(e) => setF({ ...f, usageLimit: e.target.value })}
                placeholder={t("Unlimited")}
              />
            </label>
            <label>
              {t("Uses per customer (0 = unlimited)")}
              <input
                type="number"
                min="0"
                value={f.perUserLimit}
                onChange={(e) => setF({ ...f, perUserLimit: e.target.value })}
              />
            </label>
            <label>
              {t("Expires at (optional)")}
              <input
                type="datetime-local"
                value={f.expiresAt}
                onChange={(e) => setF({ ...f, expiresAt: e.target.value })}
              />
            </label>
            <label className="span-full">
              {t("Allot to specific customer email (optional)")}
              <input
                list="allot-customers-create"
                type="email"
                value={f.ownerEmail}
                onChange={(e) => setF({ ...f, ownerEmail: e.target.value })}
                placeholder={t("Leave blank for all customers")}
              />
              <datalist id="allot-customers-create">
                {customers.map((u) => (
                  <option key={u.id} value={u.email}>
                    {u.name}
                  </option>
                ))}
              </datalist>
            </label>
          </div>
          <button className="btn btn-dark" onClick={create}>
            <span className="btn-fill" />
            <span className="btn-txt">{t("Create coupon")}</span>
          </button>
        </Card>
        <Card title={t("Promo & allotted coupons")} className="wide">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{t("Code")}</th>
                  <th>{t("Offer")}</th>
                  <th>{t("Usage")}</th>
                  <th>{t("Per user")}</th>
                  <th>{t("Status")}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {s.coupons.map((c) => {
                  const exhausted = c.usageLimit != null && c.uses >= c.usageLimit;
                  const expired = c.expiresAt && new Date(c.expiresAt) <= new Date();
                  return (
                    <Fragment key={c.code}>
                      <tr>
                        <td>
                          <b className="code">{c.code}</b>
                          {c.ownerEmail && (
                            <small className="muted" style={{ display: "block", marginTop: 4 }}>
                              👤 {c.ownerEmail}
                            </small>
                          )}
                        </td>
                        <td>
                          {c.label[lang]}
                          {c.expiresAt && (
                            <small className="muted" style={{ display: "block" }}>
                              {t("Expires")} {new Date(c.expiresAt).toLocaleDateString("en-IN")}
                            </small>
                          )}
                        </td>
                        <td>
                          {c.uses}
                          {c.usageLimit != null ? ` / ${c.usageLimit}` : " / ∞"}
                        </td>
                        <td>{c.perUserLimit === 0 ? t("Unlimited") : c.perUserLimit}</td>
                        <td>
                          <span className={`chip ${!c.active || exhausted || expired ? "bad" : "ok"}`}>
                            {exhausted
                              ? t("limit reached")
                              : expired
                                ? t("expired")
                                : c.active
                                  ? t("active")
                                  : t("inactive")}
                          </span>
                        </td>
                        <td className="row-btns">
                          <button className="btn-sm" onClick={() => s.toggleCoupon(c.code)}>
                            {c.active ? t("Disable") : t("Enable")}
                          </button>
                          {!c.personal && (
                            <button
                              className="btn-sm sun"
                              onClick={() => {
                                setAllotTarget(allotTarget === c.code ? null : c.code);
                                setAllotEmail("");
                              }}
                            >
                              {t("Allot")}
                            </button>
                          )}
                          {confirmDelCode === c.code ? (
                            <>
                              <button
                                className="btn-sm danger"
                                onClick={async () => {
                                  const r = await s.deleteCoupon(c.code);
                                  if (r?.ok !== false) s.notify(t("Coupon deleted"));
                                  setConfirmDelCode(null);
                                }}
                              >
                                {t("Confirm")}
                              </button>
                              <button className="btn-sm" onClick={() => setConfirmDelCode(null)}>
                                {t("Cancel")}
                              </button>
                            </>
                          ) : (
                            <button className="btn-sm danger" onClick={() => setConfirmDelCode(c.code)}>
                              {t("Delete")}
                            </button>
                          )}
                        </td>
                      </tr>
                      {allotTarget === c.code && (
                        <tr className="allot-row">
                          <td colSpan={6}>
                            <form onSubmit={submitAllot} className="allot-bar">
                              <span>
                                🎁 {t("Allot a personal single-use copy of")} <b className="code">{c.code}</b>:
                              </span>
                              <input
                                list="allot-customers"
                                type="email"
                                value={allotEmail}
                                onChange={(e) => setAllotEmail(e.target.value)}
                                placeholder={t("Customer email (e.g. aarav@example.in)")}
                                autoFocus
                                required
                              />
                              <button type="submit" className="btn-sm sun">
                                {t("Send to customer")}
                              </button>
                              <button type="button" className="btn-sm" onClick={() => setAllotTarget(null)}>
                                {t("Cancel")}
                              </button>
                            </form>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
            <datalist id="allot-customers">
              {customers.map((u) => (
                <option key={u.id} value={u.email}>
                  {u.name}
                </option>
              ))}
            </datalist>
          </div>
        </Card>
      </div>
    );
  }
  const top = s.products.slice(0, 6);
  const cities = [
    "Delhi",
    "Mumbai",
    "Bengaluru",
    "Chandigarh",
    "Pune",
    "Jalandhar",
  ];
  return (
    <div className="dgrid">
      <Card title={t("Top products (units sold)")}>
        <BarChart
          data={[142, 128, 117, 96, 88, 71]}
          labels={top.map((p) => p.emoji)}
        />
      </Card>
      <Card title={t("Orders by city")}>
        <BarChart
          data={[320, 290, 260, 180, 150, 140]}
          labels={cities.map((c) => c.slice(0, 3))}
          color="var(--moss)"
        />
      </Card>
    </div>
  );
}

/* ============ PROFILE & ACCOUNT ============ */
function DeleteAccountModal({ user, onClose, onConfirm }) {
  const { t } = useI18n();
  const [confirmTxt, setConfirmTxt] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (confirmTxt.trim() !== "DELETE")
      return setErr(t("Type DELETE in capital letters to confirm"));
    if (!password)
      return setErr(t("Enter your current password to verify your identity"));
    setErr("");
    setBusy(true);
    const r = await onConfirm({ password, confirm: "DELETE" });
    setBusy(false);
    if (r?.ok === false) setErr(r.error || t("Could not delete account"));
  };

  return (
    <motion.div
      className="pay-scrim"
      data-lenis-prevent
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={() => !busy && onClose()}
    >
      <motion.form
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="del-acc-title"
        initial={{ y: 36, scale: 0.97, opacity: 0 }}
        animate={{ y: 0, scale: 1, opacity: 1 }}
        exit={{ y: 24, opacity: 0 }}
        transition={{ type: "spring", damping: 24, stiffness: 260 }}
        onClick={(e) => e.stopPropagation()}
        onSubmit={submit}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
          }}
        >
          <span className="chip bad">⚠️ {t("Permanent action")}</span>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label={t("Close")}
            style={{ fontSize: "1.1rem", opacity: 0.65 }}
          >
            ✕
          </button>
        </div>
        <h3 id="del-acc-title" className="h3" style={{ color: "var(--chili)" }}>
          {t("Delete your Prakriti account?")}
        </h3>
        <p className="muted small">
          {t(
            "This will permanently remove your profile, saved addresses, basket, and active listings for",
          )}{" "}
          <b>{user.email}</b>.{" "}
          {t(
            "Any existing order receipts are retained solely for legal and accounting records. This action cannot be undone.",
          )}
        </p>
        <label>
          {t("Type DELETE to confirm")}
          <input
            value={confirmTxt}
            onChange={(e) => setConfirmTxt(e.target.value)}
            placeholder="DELETE"
            autoComplete="off"
          />
        </label>
        <label>
          {t("Current password")}
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            autoComplete="current-password"
          />
        </label>
        {err && (
          <p
            className="hint bad"
            role="alert"
            style={{ color: "var(--chili)", fontWeight: 600 }}
          >
            {err}
          </p>
        )}
        <div
          className="row-btns"
          style={{ justifyContent: "flex-end", marginTop: 6 }}
        >
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onClose}
            disabled={busy}
          >
            <span className="btn-fill" />
            <span className="btn-txt">{t("Keep my account")}</span>
          </button>
          <button
            type="submit"
            className="btn-sm danger"
            disabled={busy}
            style={{ padding: "14px 24px", fontSize: ".92rem" }}
          >
            {busy ? t("Deleting…") : t("Permanently delete account")}
          </button>
        </div>
      </motion.form>
    </motion.div>
  );
}

function ProfilePanel({ onDeleted }) {
  const { t } = useI18n();
  const s = useStore();
  const u = s.user;
  const role = u.role;
  const sellerProf =
    role === "seller"
      ? s.sellers.find((x) => x.id === u.sellerId) ||
        SELLERS.find((x) => x.id === u.sellerId)
      : null;
  const farmerProf =
    role === "farmer"
      ? s.farmers.find((x) => x.id === u.farmerId) ||
        FARMERS.find((x) => x.id === u.farmerId)
      : null;
  const yr = new Date().getFullYear();

  const [f, setF] = useState({
    name: u.name || "",
    phone: u.phone || "",
    city: u.city || sellerProf?.city || "Jalandhar",
    owner: sellerProf?.owner || u.name || "",
    village: farmerProf?.village || u.city || "",
    state:
      (role === "farmer" ? farmerProf?.state : sellerProf?.state) || "Punjab",
    acres: farmerProf?.acres ? String(farmerProf.acres) : "",
    crops: farmerProf?.crops || "",
    since: String(
      (role === "farmer" ? farmerProf?.since : sellerProf?.since) || yr,
    ),
    bio: (role === "farmer" ? farmerProf?.bio?.en : sellerProf?.bio?.en) || "",
  });
  const [busy, setBusy] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const save = async (e) => {
    e.preventDefault();
    if (f.name.trim().length < 2)
      return s.notify(t("Name must be at least 2 characters"), "err");
    if (f.phone.trim() && !/^[6-9]\d{9}$/.test(f.phone.trim()))
      return s.notify(t("Enter a valid 10-digit Indian mobile number"), "err");
    const payload = { name: f.name.trim(), phone: f.phone.trim() };
    if (role === "customer" || role === "admin") {
      payload.city = f.city.trim();
    } else if (role === "seller") {
      if (f.owner.trim().length < 2)
        return s.notify(t("Enter the owner or contact name"), "err");
      Object.assign(payload, {
        owner: f.owner.trim(),
        city: f.city.trim(),
        state: f.state,
        since: Number(f.since) || yr,
        bio: f.bio.trim(),
      });
    } else if (role === "farmer") {
      if (f.village.trim().length < 2)
        return s.notify(t("Enter your village, town or district"), "err");
      if (f.acres && !(Number(f.acres) >= 1))
        return s.notify(t("Farm size must be at least 1 acre"), "err");
      Object.assign(payload, {
        village: f.village.trim(),
        city: f.village.trim().split(",")[0].trim(),
        state: f.state,
        ...(f.acres ? { acres: Number(f.acres) } : {}),
        crops: f.crops.trim(),
        since: Number(f.since) || yr,
        bio: f.bio.trim(),
      });
    }
    setBusy(true);
    const r = await s.updateProfile(payload);
    setBusy(false);
    if (r?.ok) s.notify(t("Profile updated"));
  };

  const handleDelete = async (creds) => {
    const r = await s.deleteAccount(creds);
    if (r?.ok) {
      setConfirmOpen(false);
      s.notify(t("Your account has been deleted"));
      onDeleted();
    }
    return r;
  };

  return (
    <div className="dgrid">
      <Card
        title={t("Profile details")}
        className={role === "admin" ? "wide" : ""}
        right={
          <span className={`chip ${u.status === "active" ? "ok" : "warn"}`}>
            {t(u.status)}
          </span>
        }
      >
        <form onSubmit={save}>
          <LocationPicker
            label={t("Pick location on map")}
            onSelect={(loc) => {
              if (role === "farmer")
                setF((p) => ({
                  ...p,
                  village: loc.locality || loc.village || p.village,
                  state: loc.state || p.state,
                }));
              else
                setF((p) => ({
                  ...p,
                  city: loc.city || p.city,
                  state: loc.state || p.state,
                }));
            }}
          />
          <div className="form-grid">
            <label>
              {t("Email")}
              <input
                value={u.email}
                disabled
                style={{ opacity: 0.7, cursor: "not-allowed" }}
              />
            </label>
            <label>
              {role === "seller"
                ? t("Store / Collective name")
                : role === "farmer"
                  ? t("Farmer / Farm name")
                  : t("Full name")}
              <input
                value={f.name}
                onChange={(e) => setF({ ...f, name: e.target.value })}
                required
              />
            </label>
            <label>
              {t("Mobile number")}
              <input
                inputMode="numeric"
                maxLength={10}
                value={f.phone}
                onChange={(e) => setF({ ...f, phone: e.target.value })}
                placeholder="9876543210"
              />
            </label>

            {(role === "customer" || role === "admin") && (
              <label>
                {t("City / Town")}
                <input
                  list="in-cities-prof"
                  value={f.city}
                  onChange={(e) => setF({ ...f, city: e.target.value })}
                  placeholder="e.g. Jalandhar, Pune, Guwahati"
                />
                <datalist id="in-cities-prof">
                  {CITIES.map(([c]) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </label>
            )}

            {role === "seller" && (
              <>
                <label>
                  {t("Owner / Contact name")}
                  <input
                    value={f.owner}
                    onChange={(e) => setF({ ...f, owner: e.target.value })}
                  />
                </label>
                <label>
                  {t("City")}
                  <input
                    value={f.city}
                    onChange={(e) => setF({ ...f, city: e.target.value })}
                  />
                </label>
                <label>
                  {t("State")}
                  <select
                    value={f.state}
                    onChange={(e) => setF({ ...f, state: e.target.value })}
                  >
                    {STATES.map((st) => (
                      <option key={st}>{st}</option>
                    ))}
                  </select>
                </label>
                <label>
                  {t("Operating since")}
                  <input
                    type="number"
                    min="1950"
                    max={yr}
                    value={f.since}
                    onChange={(e) => setF({ ...f, since: e.target.value })}
                  />
                </label>
                <label className="span2">
                  {t("About your store")}
                  <textarea
                    rows="3"
                    value={f.bio}
                    onChange={(e) => setF({ ...f, bio: e.target.value })}
                  />
                </label>
              </>
            )}

            {role === "farmer" && (
              <>
                <label>
                  {t("Village / Town / District")}
                  <input
                    value={f.village}
                    onChange={(e) => setF({ ...f, village: e.target.value })}
                    placeholder="e.g. Phagwara, Kapurthala"
                  />
                </label>
                <label>
                  {t("State")}
                  <select
                    value={f.state}
                    onChange={(e) => setF({ ...f, state: e.target.value })}
                  >
                    {STATES.map((st) => (
                      <option key={st}>{st}</option>
                    ))}
                  </select>
                </label>
                <label>
                  {t("Farm size (acres)")}
                  <input
                    type="number"
                    min="1"
                    value={f.acres}
                    onChange={(e) => setF({ ...f, acres: e.target.value })}
                  />
                </label>
                <label>
                  {t("Organic since (year)")}
                  <input
                    type="number"
                    min="1950"
                    max={yr}
                    value={f.since}
                    onChange={(e) => setF({ ...f, since: e.target.value })}
                  />
                </label>
                <label className="span2">
                  {t("Primary organic crops")}
                  <input
                    value={f.crops}
                    onChange={(e) => setF({ ...f, crops: e.target.value })}
                    placeholder="e.g. Wheat, Basmati Rice, Turmeric"
                  />
                </label>
                <label className="span2">
                  {t("About your farm")}
                  <textarea
                    rows="3"
                    value={f.bio}
                    onChange={(e) => setF({ ...f, bio: e.target.value })}
                  />
                </label>
              </>
            )}
          </div>
          <button className="btn btn-dark" type="submit" disabled={busy}>
            <span className="btn-fill" />
            <span className="btn-txt">
              {busy ? t("Saving…") : t("Save changes")}
            </span>
          </button>
        </form>
      </Card>

      {role !== "admin" && (() => {
        const inDeliveryCount =
          role === "customer"
            ? s.orders.filter((o) => o.userId === u.id && o.status === "ACTIVE" && getStage(o) < 6).length
            : role === "seller"
              ? s.orders.filter((o) => o.status === "ACTIVE" && o.items.some((i) => i.sellerId === u.sellerId && i.stage < 6)).length
              : s.orders.filter((o) => o.status === "ACTIVE" && o.items.some((i) => i.farmerId === u.farmerId && i.stage < 6)).length;
        return (
          <Card title={t("Account & security")}>
            <p className="muted small" style={{ marginBottom: 18 }}>
              {t("Need to leave Prakriti? You can permanently delete your")}{" "}
              {t(role)} {t("account and personal data below.")}
            </p>
            {inDeliveryCount > 0 && (
              <p className="hint bad" role="alert" style={{ marginBottom: 14 }}>
                🚚 {t("Account deletion is disabled while you have {n} order(s) currently in delivery.", { n: inDeliveryCount })}
              </p>
            )}
            <button
              type="button"
              className="btn-sm danger"
              disabled={inDeliveryCount > 0}
              style={{ padding: "12px 20px", ...(inDeliveryCount > 0 ? { opacity: 0.5, cursor: "not-allowed" } : {}) }}
              onClick={() => setConfirmOpen(true)}
            >
              {t("Delete my account")}
            </button>
          </Card>
        );
      })()}

      <AnimatePresence>
        {confirmOpen && (
          <DeleteAccountModal
            user={u}
            onClose={() => setConfirmOpen(false)}
            onConfirm={handleDelete}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

const TABS = {
  customer: [
    ["overview", "Overview", "🏡"],
    ["orders", "Orders & Tracking", "📦"],
    ["subs", "Subscriptions", "🔁"],
    ["rewards", "Rewards & Coupons", "🎁"],
    ["clubs", "Clubs & Vault", "🏦"],
    ["profile", "Profile & Settings", "👤"],
  ],
  seller: [
    ["overview", "Overview", "🏡"],
    ["products", "Products & Inventory", "🧺"],
    ["orders", "Orders", "📦"],
    ["reviews", "Ratings & Reviews", "⭐"],
    ["profile", "Profile & Settings", "👤"],
  ],
  farmer: [
    ["overview", "Overview", "🏡"],
    ["crops", "Harvests & Direct Offers", "🌾"],
    ["orders", "Direct Orders", "📦"],
    ["buyers", "Wholesale Requests", "🤝"],
    ["reviews", "Ratings & Reviews", "⭐"],
    ["profile", "Profile & Settings", "👤"],
  ],
  admin: [
    ["overview", "Overview", "🏡"],
    ["users", "Users", "👥"],
    ["catalog", "Sellers & Products", "🏪"],
    ["orders", "Orders", "📦"],
    ["coupons", "Coupons", "🎟️"],
    ["analytics", "Analytics", "📈"],
    ["profile", "Profile & Settings", "👤"],
  ],
};
const VIEW = {
  customer: Customer,
  seller: Seller,
  farmer: Farmer,
  admin: Admin,
};

export default function Dashboard() {
  const { t } = useI18n();
  const { user, logout } = useStore();
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  if (!user) return <Navigate to="/auth" replace />;
  const View = VIEW[user.role];
  const tabs = TABS[user.role];
  const reqTab = params.get("tab");
  const tab = tabs.some(([id]) => id === reqTab) ? reqTab : "overview";
  const setTab = (next) =>
    setParams(next === "overview" ? {} : { tab: next }, { replace: true });
  return (
    <div className="page wrap dash">
      <aside className="dash-side">
        <div className="who">
          <span className="seller-avatar sm">{user.name[0]}</span>
          <div>
            <b>{user.name}</b>
            <small className="mono">
              {t(user.role)}
              {user.city ? ` · ${user.city}` : ""}
            </small>
          </div>
        </div>
        <nav>
          {tabs.map(([id, label, icon]) => (
            <button
              key={id}
              className={tab === id ? "on" : ""}
              onClick={() => setTab(id)}
              data-cursor="hover"
            >
              <span>{icon}</span>
              {t(label)}
            </button>
          ))}
        </nav>
        <div className="side-foot">
          <button
            className="link"
            onClick={() => {
              logout();
              nav("/");
            }}
          >
            {t("Sign out")}
          </button>
        </div>
      </aside>
      <main className="dash-main">
        <header className="dash-head">
          <p className="eyebrow">
            {t(user.role)} {t("dashboard")}
          </p>
          <h1 className="h2">
            {t("Namaste")}, {user.name.split(" ")[0]} 🙏
          </h1>
        </header>
        {(user.role === "seller" || user.role === "farmer") &&
          user.status === "pending" && (
            <div
              className="dcard"
              style={{
                marginBottom: 20,
                background: "#FFE7BA",
                borderColor: "#E5A93B",
              }}
            >
              <b>⏳ {t("Verification pending")}</b> —{" "}
              {t(
                "An admin must approve your account before your listings go live to buyers. You can complete your profile in the meantime.",
              )}
            </div>
          )}
        {(user.role === "seller" || user.role === "farmer") && (
          <RatingBanner
            id={user.role === "seller" ? user.sellerId : user.farmerId || "f1"}
          />
        )}
        <AnimatePresence mode="wait">
          <motion.div
            key={user.role + tab}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            {tab === "profile" ? (
              <ProfilePanel onDeleted={() => nav("/")} />
            ) : (
              <View tab={tab} onTab={setTab} />
            )}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
export { VIEW, TABS };
