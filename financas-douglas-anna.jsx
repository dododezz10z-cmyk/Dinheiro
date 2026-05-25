import { useState, useEffect, useMemo } from "react";

const THEMES = {
  Douglas: {
    name: "Douglas",
    primary: "#4CAF82",
    primaryLight: "#E8F5EE",
    primaryMid: "#A8D5BB",
    primaryDark: "#2E7D52",
    gradient: "linear-gradient(135deg, #4CAF82 0%, #2E7D52 100%)",
    badge: "#D4EDDF",
    badgeText: "#1B5E38",
    cardBorder: "#B8DECA",
  },
  Anna: {
    name: "Anna",
    primary: "#E8829A",
    primaryLight: "#FDF0F3",
    primaryMid: "#F4C2CE",
    primaryDark: "#C45A72",
    gradient: "linear-gradient(135deg, #E8829A 0%, #C45A72 100%)",
    badge: "#FAD7DF",
    badgeText: "#7D1E35",
    cardBorder: "#F2B5C2",
  },
};

const CATEGORIES = [
  { id: "casa", label: "Casa", emoji: "🏠" },
  { id: "comida", label: "Comida", emoji: "🍽️" },
  { id: "gasolina", label: "Gasolina", emoji: "⛽" },
  { id: "lazer", label: "Lazer", emoji: "🎉" },
  { id: "saude", label: "Saúde", emoji: "💊" },
  { id: "educacao", label: "Educação", emoji: "📚" },
  { id: "roupas", label: "Roupas", emoji: "👗" },
  { id: "transporte", label: "Transporte", emoji: "🚗" },
  { id: "viagem", label: "Viagem", emoji: "✈️" },
  { id: "pets", label: "Pets", emoji: "🐾" },
  { id: "assinaturas", label: "Assinaturas", emoji: "📱" },
  { id: "outros", label: "Outros", emoji: "📦" },
];

const CARDS = ["Nubank", "Itaú", "Bradesco", "Santander", "Inter", "C6 Bank", "XP", "BTG", "Outro"];

const FIXED_BILLS_DEFAULT = [
  { id: 1, name: "Aluguel", amount: 2500, category: "casa", owner: "Ambos", dueDay: 5 },
  { id: 2, name: "Internet", amount: 120, category: "casa", owner: "Ambos", dueDay: 10 },
  { id: 3, name: "Energia", amount: 200, category: "casa", owner: "Ambos", dueDay: 15 },
];

// Limite total compartilhado, dividido por cartão
const CREDIT_LIMIT_DEFAULT = {
  total: 15000,
  byCard: {
    Nubank: 5000,
    Itaú: 4000,
    Bradesco: 3000,
    Santander: 3000,
    Inter: 2000,
    "C6 Bank": 2000,
    XP: 2000,
    BTG: 2000,
    Outro: 2000,
  },
};

const fmtBRL = (v) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v || 0);

const getMonthKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

const MONTHS_PT = ["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];

export default function App() {
  const [activeUser, setActiveUser] = useState("Douglas");
  const [activeTab, setActiveTab] = useState("dashboard");
  const [expenses, setExpenses] = useState(() => {
    try { return JSON.parse(localStorage.getItem("fin_expenses") || "[]"); } catch { return []; }
  });
  const [fixedBills, setFixedBills] = useState(() => {
    try { return JSON.parse(localStorage.getItem("fin_fixed") || JSON.stringify(FIXED_BILLS_DEFAULT)); } catch { return FIXED_BILLS_DEFAULT; }
  });
  const [creditLimit, setCreditLimit] = useState(() => {
    try { return JSON.parse(localStorage.getItem("fin_limits") || JSON.stringify(CREDIT_LIMIT_DEFAULT)); } catch { return CREDIT_LIMIT_DEFAULT; }
  });
  const [showForm, setShowForm] = useState(false);
  const [showLimitModal, setShowLimitModal] = useState(false);
  const [showFixedModal, setShowFixedModal] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState(getMonthKey());
  const [formType, setFormType] = useState("credit");

  const theme = THEMES[activeUser];

  useEffect(() => { localStorage.setItem("fin_expenses", JSON.stringify(expenses)); }, [expenses]);
  useEffect(() => { localStorage.setItem("fin_fixed", JSON.stringify(fixedBills)); }, [fixedBills]);
  useEffect(() => { localStorage.setItem("fin_limits", JSON.stringify(creditLimit)); }, [creditLimit]);

  const monthExpenses = useMemo(() =>
    expenses.filter((e) => e.month === selectedMonth), [expenses, selectedMonth]);

  const userExpenses = useMemo(() =>
    monthExpenses.filter((e) => e.owner === activeUser), [monthExpenses, activeUser]);

  const totalByUser = (user) =>
    monthExpenses.filter((e) => e.owner === user).reduce((s, e) => s + (e.installmentValue || e.amount), 0);

  // Crédito usado por cartão (todos os usuários juntos, limite é compartilhado)
  const usedCreditByCard = useMemo(() => {
    const map = {};
    monthExpenses.filter(e => e.type === "credit").forEach(e => {
      map[e.card] = (map[e.card] || 0) + (e.installmentValue || e.amount);
    });
    return map;
  }, [monthExpenses]);

  const totalUsedCredit = Object.values(usedCreditByCard).reduce((s, v) => s + v, 0);
  const totalLimit = creditLimit.total || 0;
  const totalCreditPct = totalLimit > 0 ? Math.min((totalUsedCredit / totalLimit) * 100, 100) : 0;

  const totalFixed = fixedBills.reduce((s, b) => s + b.amount, 0);

  const byCategory = useMemo(() => {
    const map = {};
    userExpenses.forEach((e) => {
      const val = e.installmentValue || e.amount;
      map[e.category] = (map[e.category] || 0) + val;
    });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [userExpenses]);

  const totalThisUser = totalByUser(activeUser);

  const availableMonths = useMemo(() => {
    const months = new Set(expenses.map((e) => e.month));
    months.add(getMonthKey());
    return Array.from(months).sort().reverse();
  }, [expenses]);

  return (
    <div style={{ fontFamily: "'Outfit', 'Segoe UI', sans-serif", minHeight: "100vh", background: "#F7F8FA", paddingBottom: 80 }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        input, select, textarea { font-family: inherit; }
        .btn-primary { background: ${theme.gradient}; color: #fff; border: none; border-radius: 12px; padding: 12px 20px; font-size: 15px; font-weight: 600; cursor: pointer; transition: opacity .2s, transform .1s; }
        .btn-primary:hover { opacity: .9; }
        .btn-primary:active { transform: scale(.98); }
        .btn-ghost { background: transparent; border: 1.5px solid ${theme.cardBorder}; color: ${theme.primaryDark}; border-radius: 10px; padding: 8px 16px; font-size: 14px; font-weight: 500; cursor: pointer; transition: background .2s; }
        .btn-ghost:hover { background: ${theme.primaryLight}; }
        .input-field { width: 100%; padding: 11px 14px; border: 1.5px solid #E0E3EB; border-radius: 10px; font-size: 14px; background: #fff; color: #1A1D2E; transition: border-color .2s; outline: none; }
        .input-field:focus { border-color: ${theme.primary}; }
        .card { background: #fff; border-radius: 16px; padding: 18px; box-shadow: 0 2px 12px rgba(0,0,0,.06); }
        .tag { display: inline-flex; align-items: center; gap: 4px; padding: 4px 10px; border-radius: 20px; font-size: 12px; font-weight: 600; }
        .overlay { position: fixed; inset: 0; background: rgba(0,0,0,.45); z-index: 100; display: flex; align-items: flex-end; justify-content: center; }
        .modal { background: #fff; border-radius: 24px 24px 0 0; width: 100%; max-width: 600px; padding: 24px; max-height: 92vh; overflow-y: auto; }
        .modal-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
        .close-btn { background: #F0F1F5; border: none; border-radius: 50%; width: 32px; height: 32px; cursor: pointer; font-size: 18px; display: flex; align-items: center; justify-content: center; }
        .nav-item { display: flex; flex-direction: column; align-items: center; gap: 3px; flex: 1; padding: 8px 4px; background: none; border: none; cursor: pointer; font-size: 10px; font-weight: 500; color: #9CA3AF; transition: color .2s; }
        .nav-item.active { color: ${theme.primary}; }
        .progress-bar { height: 8px; background: #F0F1F5; border-radius: 99px; overflow: hidden; }
        .progress-fill { height: 100%; border-radius: 99px; transition: width .6s ease; }
        label { display: block; font-size: 13px; font-weight: 600; color: #6B7280; margin-bottom: 6px; }
        .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
        @media (min-width: 640px) { .modal { border-radius: 24px; margin: auto; max-height: 90vh; } .overlay { align-items: center; } }
        @media (min-width: 1024px) { .main-layout { max-width: 900px; margin: 0 auto; } }
      `}</style>

      {/* Header */}
      <div style={{ background: theme.gradient, padding: "24px 20px 40px", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", top: -40, right: -40, width: 160, height: 160, borderRadius: "50%", background: "rgba(255,255,255,.08)" }} />
        <div style={{ position: "absolute", bottom: -20, left: -20, width: 100, height: 100, borderRadius: "50%", background: "rgba(255,255,255,.06)" }} />
        <div style={{ position: "relative", zIndex: 1 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <div>
              <p style={{ color: "rgba(255,255,255,.75)", fontSize: 13 }}>Olá,</p>
              <h1 style={{ color: "#fff", fontSize: 22, fontWeight: 700 }}>{activeUser}</h1>
            </div>
            {/* User switcher — sem emojis */}
            <div style={{ display: "flex", background: "rgba(255,255,255,.15)", borderRadius: 30, padding: 4, gap: 4 }}>
              {["Douglas", "Anna"].map(u => (
                <button key={u} onClick={() => setActiveUser(u)}
                  style={{ padding: "6px 14px", borderRadius: 24, border: "none", cursor: "pointer", fontWeight: 600, fontSize: 13, transition: "all .2s",
                    background: activeUser === u ? "#fff" : "transparent",
                    color: activeUser === u ? theme.primaryDark : "rgba(255,255,255,.9)" }}>
                  {u}
                </button>
              ))}
            </div>
          </div>

          {/* Month selector */}
          <div style={{ marginBottom: 20 }}>
            <select value={selectedMonth} onChange={e => setSelectedMonth(e.target.value)}
              style={{ background: "rgba(255,255,255,.2)", border: "none", color: "#fff", padding: "6px 12px", borderRadius: 20, fontSize: 13, fontWeight: 600, outline: "none", cursor: "pointer" }}>
              {availableMonths.map(m => {
                const [y, mo] = m.split("-");
                return <option key={m} value={m} style={{ color: "#1A1D2E", background: "#fff" }}>{MONTHS_PT[+mo - 1]}/{y}</option>;
              })}
            </select>
          </div>

          {/* Summary cards */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            {[
              { label: `Total ${activeUser}`, value: fmtBRL(totalThisUser), sub: "este mês" },
              { label: "Limite utilizado", value: fmtBRL(totalUsedCredit), sub: `de ${fmtBRL(totalLimit)}` },
            ].map((s, i) => (
              <div key={i} style={{ background: "rgba(255,255,255,.18)", borderRadius: 14, padding: "14px 16px" }}>
                <p style={{ color: "rgba(255,255,255,.75)", fontSize: 11, marginBottom: 4, fontWeight: 500 }}>{s.label}</p>
                <p style={{ color: "#fff", fontSize: 18, fontWeight: 700 }}>{s.value}</p>
                <p style={{ color: "rgba(255,255,255,.6)", fontSize: 11 }}>{s.sub}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Credit limit bar — total compartilhado por cartão */}
      <div className="main-layout" style={{ padding: "0 16px" }}>
        <div className="card" style={{ marginTop: -18, borderRadius: 18, marginBottom: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <div>
              <p style={{ fontSize: 12, color: "#9CA3AF", fontWeight: 500 }}>💳 Limite Total Compartilhado</p>
              <p style={{ fontSize: 15, fontWeight: 700, color: "#1A1D2E" }}>
                {fmtBRL(totalUsedCredit)} <span style={{ fontWeight: 400, color: "#9CA3AF", fontSize: 13 }}>/ {fmtBRL(totalLimit)}</span>
              </p>
            </div>
            <button className="btn-ghost" style={{ fontSize: 12, padding: "6px 12px" }} onClick={() => setShowLimitModal(true)}>Editar</button>
          </div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${totalCreditPct}%`, background: totalCreditPct > 80 ? "#EF4444" : totalCreditPct > 60 ? "#F59E0B" : theme.gradient }} />
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6 }}>
            <p style={{ fontSize: 11, color: "#9CA3AF" }}>{totalCreditPct.toFixed(0)}% utilizado</p>
            <p style={{ fontSize: 11, color: "#9CA3AF" }}>Disponível: {fmtBRL(totalLimit - totalUsedCredit)}</p>
          </div>

          {/* Breakdown por cartão */}
          {Object.keys(usedCreditByCard).length > 0 && (
            <div style={{ marginTop: 14, borderTop: "1px solid #F0F1F5", paddingTop: 12 }}>
              <p style={{ fontSize: 12, color: "#9CA3AF", fontWeight: 600, marginBottom: 8 }}>Por cartão</p>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {Object.entries(usedCreditByCard).map(([card, used]) => {
                  const cardLimit = creditLimit.byCard?.[card] || 0;
                  const pct = cardLimit > 0 ? Math.min((used / cardLimit) * 100, 100) : 0;
                  return (
                    <div key={card}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}>
                        <span style={{ fontSize: 12, color: "#4B5563", fontWeight: 500 }}>💳 {card}</span>
                        <span style={{ fontSize: 12, color: "#1A1D2E", fontWeight: 600 }}>
                          {fmtBRL(used)}{cardLimit > 0 ? ` / ${fmtBRL(cardLimit)}` : ""}
                        </span>
                      </div>
                      {cardLimit > 0 && (
                        <div style={{ height: 4, background: "#F0F1F5", borderRadius: 99, overflow: "hidden" }}>
                          <div style={{ height: "100%", width: `${pct}%`, background: pct > 80 ? "#EF4444" : theme.gradient, borderRadius: 99, transition: "width .5s" }} />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="main-layout" style={{ padding: "0 16px 8px" }}>
        <div style={{ display: "flex", background: "#F0F1F5", borderRadius: 12, padding: 4, gap: 4 }}>
          {[
            { id: "dashboard", label: "Resumo" },
            { id: "expenses", label: "Lançamentos" },
            { id: "fixed", label: "Contas Fixas" },
          ].map(t => (
            <button key={t.id} onClick={() => setActiveTab(t.id)}
              style={{ flex: 1, padding: "9px 4px", border: "none", cursor: "pointer", borderRadius: 9, fontWeight: 600, fontSize: 13, transition: "all .2s",
                background: activeTab === t.id ? "#fff" : "transparent",
                color: activeTab === t.id ? theme.primaryDark : "#9CA3AF",
                boxShadow: activeTab === t.id ? "0 1px 4px rgba(0,0,0,.08)" : "none" }}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="main-layout" style={{ padding: "0 16px" }}>

        {/* DASHBOARD TAB */}
        {activeTab === "dashboard" && (
          <div>
            <div className="card" style={{ marginBottom: 12 }}>
              <h3 style={{ fontSize: 15, fontWeight: 700, color: "#1A1D2E", marginBottom: 14 }}>Por Categoria — {activeUser}</h3>
              {byCategory.length === 0 && (
                <p style={{ color: "#9CA3AF", fontSize: 14, textAlign: "center", padding: "12px 0" }}>Nenhum gasto lançado ainda.</p>
              )}
              {byCategory.map(([catId, val]) => {
                const cat = CATEGORIES.find(c => c.id === catId) || { emoji: "📦", label: catId };
                const pct = totalThisUser > 0 ? (val / totalThisUser) * 100 : 0;
                return (
                  <div key={catId} style={{ marginBottom: 12 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                      <span style={{ fontSize: 14, fontWeight: 500, color: "#1A1D2E" }}>{cat.emoji} {cat.label}</span>
                      <span style={{ fontSize: 14, fontWeight: 700, color: theme.primaryDark }}>{fmtBRL(val)}</span>
                    </div>
                    <div className="progress-bar">
                      <div className="progress-fill" style={{ width: `${pct}%`, background: theme.gradient }} />
                    </div>
                    <p style={{ fontSize: 11, color: "#9CA3AF", marginTop: 3 }}>{pct.toFixed(0)}% do total</p>
                  </div>
                );
              })}
            </div>

            {/* Totais do mês */}
            <div className="card" style={{ marginBottom: 12 }}>
              <h3 style={{ fontSize: 15, fontWeight: 700, color: "#1A1D2E", marginBottom: 12 }}>Totais do Mês</h3>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {["Douglas", "Anna"].map(u => {
                  const t = totalByUser(u);
                  const th = THEMES[u];
                  return (
                    <div key={u} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 14px", background: th.primaryLight, borderRadius: 10, border: `1px solid ${th.cardBorder}` }}>
                      <p style={{ fontSize: 14, fontWeight: 600, color: th.primaryDark }}>{u}</p>
                      <p style={{ fontSize: 16, fontWeight: 700, color: th.primaryDark }}>{fmtBRL(t)}</p>
                    </div>
                  );
                })}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 14px", background: "#F8F9FB", borderRadius: 10 }}>
                  <p style={{ fontSize: 13, color: "#6B7280", fontWeight: 500 }}>Contas fixas</p>
                  <p style={{ fontSize: 15, fontWeight: 700, color: "#1A1D2E" }}>{fmtBRL(totalFixed)}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* EXPENSES TAB */}
        {activeTab === "expenses" && (
          <div>
            <div style={{ marginBottom: 12, display: "flex", gap: 8 }}>
              <button className="btn-primary" style={{ flex: 1 }} onClick={() => { setFormType("credit"); setShowForm(true); }}>
                + Cartão de Crédito
              </button>
              <button className="btn-ghost" style={{ flex: 1 }} onClick={() => { setFormType("debit"); setShowForm(true); }}>
                + Despesa Geral
              </button>
            </div>

            {userExpenses.length === 0 && (
              <div className="card" style={{ textAlign: "center", padding: "32px 16px" }}>
                <p style={{ fontSize: 36, marginBottom: 8 }}>💸</p>
                <p style={{ color: "#9CA3AF", fontSize: 14 }}>Nenhum lançamento este mês.</p>
              </div>
            )}

            {userExpenses.slice().reverse().map((exp) => {
              const cat = CATEGORIES.find(c => c.id === exp.category) || { emoji: "📦", label: exp.category };
              return (
                <div key={exp.id} className="card" style={{ marginBottom: 10, display: "flex", alignItems: "center", gap: 12 }}>
                  <div style={{ width: 42, height: 42, borderRadius: 12, background: theme.primaryLight, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, flexShrink: 0 }}>
                    {cat.emoji}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                      <p style={{ fontWeight: 600, fontSize: 14, color: "#1A1D2E", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {exp.description || cat.label}
                      </p>
                      <p style={{ fontWeight: 700, fontSize: 15, color: theme.primaryDark, flexShrink: 0, marginLeft: 8 }}>
                        {fmtBRL(exp.installmentValue || exp.amount)}
                      </p>
                    </div>
                    <div style={{ display: "flex", gap: 6, marginTop: 4, flexWrap: "wrap" }}>
                      <span className="tag" style={{ background: theme.badge, color: theme.badgeText }}>{cat.emoji} {cat.label}</span>
                      {exp.type === "credit" && <span className="tag" style={{ background: "#EEF2FF", color: "#4338CA" }}>💳 {exp.card}</span>}
                      {exp.installments > 1 && <span className="tag" style={{ background: "#FEF3C7", color: "#92400E" }}>{exp.installmentCurrent}/{exp.installments}x</span>}
                    </div>
                    {exp.note && <p style={{ fontSize: 12, color: "#9CA3AF", marginTop: 4, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>💬 {exp.note}</p>}
                    <p style={{ fontSize: 11, color: "#CBD5E1", marginTop: 2 }}>{exp.date}</p>
                  </div>
                  <button onClick={() => setExpenses(prev => prev.filter(e => e.id !== exp.id))}
                    style={{ background: "#FEF2F2", border: "none", borderRadius: 8, width: 30, height: 30, cursor: "pointer", color: "#EF4444", fontSize: 16, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    ×
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* FIXED BILLS TAB */}
        {activeTab === "fixed" && (
          <div>
            <div style={{ marginBottom: 12, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <p style={{ fontWeight: 700, fontSize: 16, color: "#1A1D2E" }}>Total: {fmtBRL(totalFixed)}/mês</p>
              <button className="btn-primary" style={{ padding: "9px 16px", fontSize: 13 }} onClick={() => setShowFixedModal(true)}>+ Adicionar</button>
            </div>
            {fixedBills.map((bill) => {
              const cat = CATEGORIES.find(c => c.id === bill.category) || { emoji: "📦", label: bill.category };
              return (
                <div key={bill.id} className="card" style={{ marginBottom: 10, display: "flex", alignItems: "center", gap: 12 }}>
                  {/* Emoji da categoria em destaque */}
                  <div style={{ width: 42, height: 42, borderRadius: 12, background: "#F0F4FF", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, flexShrink: 0 }}>
                    {cat.emoji}
                  </div>
                  <div style={{ flex: 1 }}>
                    <p style={{ fontWeight: 600, fontSize: 14, color: "#1A1D2E" }}>{bill.name}</p>
                    <div style={{ display: "flex", gap: 6, marginTop: 4, flexWrap: "wrap" }}>
                      <span className="tag" style={{ background: "#F0F4FF", color: "#3730A3" }}>{cat.emoji} {cat.label}</span>
                      <span className="tag" style={{ background: "#F0FDF4", color: "#166534" }}>👤 {bill.owner}</span>
                      {bill.dueDay && <span className="tag" style={{ background: "#FFF7ED", color: "#9A3412" }}>📅 Dia {bill.dueDay}</span>}
                    </div>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6 }}>
                    <p style={{ fontWeight: 700, fontSize: 16, color: "#1A1D2E" }}>{fmtBRL(bill.amount)}</p>
                    <button onClick={() => setFixedBills(prev => prev.filter(b => b.id !== bill.id))}
                      style={{ background: "#FEF2F2", border: "none", borderRadius: 8, width: 28, height: 28, cursor: "pointer", color: "#EF4444", fontSize: 16, display: "flex", alignItems: "center", justifyContent: "center" }}>
                      ×
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* BOTTOM NAV */}
      <div style={{ position: "fixed", bottom: 0, left: 0, right: 0, background: "#fff", borderTop: "1px solid #F0F1F5", display: "flex", zIndex: 50, boxShadow: "0 -4px 20px rgba(0,0,0,.06)" }}>
        {[
          { id: "dashboard", icon: "📊", label: "Resumo" },
          { id: "expenses", icon: "💸", label: "Gastos" },
          { id: "fixed", icon: "🏠", label: "Fixas" },
        ].map(t => (
          <button key={t.id} className={`nav-item${activeTab === t.id ? " active" : ""}`} onClick={() => setActiveTab(t.id)}>
            <span style={{ fontSize: 20 }}>{t.icon}</span>
            {t.label}
          </button>
        ))}
      </div>

      {showForm && <ExpenseForm theme={theme} formType={formType} activeUser={activeUser} selectedMonth={selectedMonth}
        onClose={() => setShowForm(false)}
        onSave={(exp) => { setExpenses(prev => [...prev, { ...exp, id: Date.now(), owner: activeUser, month: selectedMonth, date: new Date().toLocaleDateString("pt-BR") }]); setShowForm(false); }} />}

      {showLimitModal && <LimitModal theme={theme} creditLimit={creditLimit} onClose={() => setShowLimitModal(false)}
        onSave={(limits) => { setCreditLimit(limits); setShowLimitModal(false); }} />}

      {showFixedModal && <FixedBillModal theme={theme} onClose={() => setShowFixedModal(false)}
        onSave={(bill) => { setFixedBills(prev => [...prev, { ...bill, id: Date.now() }]); setShowFixedModal(false); }} />}
    </div>
  );
}

function ExpenseForm({ theme, formType, activeUser, onClose, onSave }) {
  const [form, setForm] = useState({ type: formType, card: "Nubank", category: "comida", amount: "", description: "", installments: "1", installmentCurrent: "1", note: "" });
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));
  const installAmt = parseInt(form.installments) > 1 ? (parseFloat(form.amount) / parseInt(form.installments || 1)) : parseFloat(form.amount);

  const submit = () => {
    if (!form.amount || isNaN(parseFloat(form.amount))) return;
    onSave({ ...form, amount: parseFloat(form.amount), installments: parseInt(form.installments) || 1, installmentValue: installAmt || 0, installmentCurrent: parseInt(form.installmentCurrent) || 1 });
  };

  return (
    <div className="overlay">
      <div className="modal">
        <div className="modal-header">
          <h2 style={{ fontSize: 18, fontWeight: 700, color: "#1A1D2E" }}>
            {formType === "credit" ? "💳 Cartão de Crédito" : "💸 Despesa Geral"}
          </h2>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div>
            <label>👤 Usuário</label>
            <div style={{ padding: "11px 14px", background: theme.primaryLight, borderRadius: 10, border: `1.5px solid ${theme.cardBorder}`, color: theme.primaryDark, fontWeight: 600, fontSize: 14 }}>
              {activeUser}
            </div>
          </div>

          {formType === "credit" && (
            <div>
              <label>💳 Cartão</label>
              <select className="input-field" value={form.card} onChange={e => set("card", e.target.value)}>
                {["Nubank","Itaú","Bradesco","Santander","Inter","C6 Bank","XP","BTG","Outro"].map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          )}

          <div>
            <label>🏷️ Categoria</label>
            <select className="input-field" value={form.category} onChange={e => set("category", e.target.value)}>
              {[
                { id: "casa", label: "Casa", emoji: "🏠" },
                { id: "comida", label: "Comida", emoji: "🍽️" },
                { id: "gasolina", label: "Gasolina", emoji: "⛽" },
                { id: "lazer", label: "Lazer", emoji: "🎉" },
                { id: "saude", label: "Saúde", emoji: "💊" },
                { id: "educacao", label: "Educação", emoji: "📚" },
                { id: "roupas", label: "Roupas", emoji: "👗" },
                { id: "transporte", label: "Transporte", emoji: "🚗" },
                { id: "viagem", label: "Viagem", emoji: "✈️" },
                { id: "pets", label: "Pets", emoji: "🐾" },
                { id: "assinaturas", label: "Assinaturas", emoji: "📱" },
                { id: "outros", label: "Outros", emoji: "📦" },
              ].map(c => <option key={c.id} value={c.id}>{c.emoji} {c.label}</option>)}
            </select>
          </div>

          <div>
            <label>💰 Valor Total (R$)</label>
            <input className="input-field" type="number" inputMode="decimal" placeholder="0,00" value={form.amount} onChange={e => set("amount", e.target.value)} />
          </div>

          {formType === "credit" && (
            <div className="grid-2">
              <div>
                <label>🔢 Parcelas</label>
                <select className="input-field" value={form.installments} onChange={e => set("installments", e.target.value)}>
                  {Array.from({ length: 24 }, (_, i) => i + 1).map(n => (
                    <option key={n} value={n}>{n}x {n > 1 && form.amount ? `(${new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(parseFloat(form.amount) / n)})` : ""}</option>
                  ))}
                </select>
              </div>
              <div>
                <label>📍 Parcela atual</label>
                <select className="input-field" value={form.installmentCurrent} onChange={e => set("installmentCurrent", e.target.value)}>
                  {Array.from({ length: parseInt(form.installments) || 1 }, (_, i) => i + 1).map(n => <option key={n} value={n}>{n}</option>)}
                </select>
              </div>
            </div>
          )}

          <div>
            <label>📝 Descrição</label>
            <input className="input-field" type="text" placeholder="Ex: Compras no mercado" value={form.description} onChange={e => set("description", e.target.value)} />
          </div>

          <div>
            <label>💬 Observação <span style={{ fontWeight: 400, color: "#9CA3AF" }}>(opcional)</span></label>
            <textarea className="input-field" rows={2} placeholder="Alguma observação..." value={form.note} onChange={e => set("note", e.target.value)} style={{ resize: "none" }} />
          </div>

          {form.amount && !isNaN(parseFloat(form.amount)) && (
            <div style={{ padding: "12px 16px", background: theme.primaryLight, borderRadius: 12, border: `1.5px solid ${theme.cardBorder}` }}>
              <p style={{ fontSize: 13, color: theme.primaryDark, fontWeight: 500 }}>
                {parseInt(form.installments) > 1
                  ? `Parcela ${form.installmentCurrent}/${form.installments}: ${new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(parseFloat(form.amount) / parseInt(form.installments))} · Total: ${new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(parseFloat(form.amount))}`
                  : `Valor: ${new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(parseFloat(form.amount))}`}
              </p>
            </div>
          )}

          <button className="btn-primary" onClick={submit} style={{ marginTop: 4 }}>
            Lançar Despesa
          </button>
        </div>
      </div>
    </div>
  );
}

function LimitModal({ theme, creditLimit, onClose, onSave }) {
  const [limits, setLimits] = useState({ total: creditLimit.total || 0, byCard: { ...(creditLimit.byCard || {}) } });
  const CARDS_LIST = ["Nubank","Itaú","Bradesco","Santander","Inter","C6 Bank","XP","BTG","Outro"];
  const fmtBRL = (v) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v || 0);

  return (
    <div className="overlay">
      <div className="modal">
        <div className="modal-header">
          <h2 style={{ fontSize: 18, fontWeight: 700 }}>💳 Limites de Crédito</h2>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div>
            <label>🏦 Limite Total Compartilhado (R$)</label>
            <input className="input-field" type="number" value={limits.total}
              onChange={e => setLimits(p => ({ ...p, total: parseFloat(e.target.value) || 0 }))} />
          </div>
          <p style={{ fontSize: 13, fontWeight: 600, color: "#6B7280", marginBottom: -6 }}>Limite por cartão (R$)</p>
          {CARDS_LIST.map(card => (
            <div key={card}>
              <label>💳 {card}</label>
              <input className="input-field" type="number" value={limits.byCard[card] || ""}
                placeholder="0,00"
                onChange={e => setLimits(p => ({ ...p, byCard: { ...p.byCard, [card]: parseFloat(e.target.value) || 0 } }))} />
            </div>
          ))}
          <div style={{ padding: "10px 14px", background: "#F8F9FB", borderRadius: 10 }}>
            <p style={{ fontSize: 13, color: "#6B7280" }}>
              Soma dos cartões: <strong style={{ color: "#1A1D2E" }}>{fmtBRL(Object.values(limits.byCard).reduce((s, v) => s + v, 0))}</strong>
            </p>
          </div>
          <button className="btn-primary" onClick={() => onSave(limits)}>Salvar Limites</button>
        </div>
      </div>
    </div>
  );
}

function FixedBillModal({ theme, onClose, onSave }) {
  const [form, setForm] = useState({ name: "", amount: "", category: "casa", owner: "Ambos", dueDay: "" });
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));
  const CATEGORIES = [
    { id: "casa", label: "Casa", emoji: "🏠" },
    { id: "comida", label: "Comida", emoji: "🍽️" },
    { id: "gasolina", label: "Gasolina", emoji: "⛽" },
    { id: "lazer", label: "Lazer", emoji: "🎉" },
    { id: "saude", label: "Saúde", emoji: "💊" },
    { id: "educacao", label: "Educação", emoji: "📚" },
    { id: "roupas", label: "Roupas", emoji: "👗" },
    { id: "transporte", label: "Transporte", emoji: "🚗" },
    { id: "viagem", label: "Viagem", emoji: "✈️" },
    { id: "pets", label: "Pets", emoji: "🐾" },
    { id: "assinaturas", label: "Assinaturas", emoji: "📱" },
    { id: "outros", label: "Outros", emoji: "📦" },
  ];
  const submit = () => {
    if (!form.name || !form.amount) return;
    onSave({ ...form, amount: parseFloat(form.amount) });
  };
  return (
    <div className="overlay">
      <div className="modal">
        <div className="modal-header">
          <h2 style={{ fontSize: 18, fontWeight: 700 }}>🏠 Nova Conta Fixa</h2>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div>
            <label>Nome da conta</label>
            <input className="input-field" placeholder="Ex: Aluguel, Internet..." value={form.name} onChange={e => set("name", e.target.value)} />
          </div>
          <div>
            <label>💰 Valor (R$)</label>
            <input className="input-field" type="number" inputMode="decimal" placeholder="0,00" value={form.amount} onChange={e => set("amount", e.target.value)} />
          </div>
          <div>
            <label>🏷️ Categoria</label>
            <select className="input-field" value={form.category} onChange={e => set("category", e.target.value)}>
              {CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.emoji} {c.label}</option>)}
            </select>
          </div>
          <div>
            <label>👤 Responsável</label>
            <select className="input-field" value={form.owner} onChange={e => set("owner", e.target.value)}>
              <option value="Ambos">Ambos</option>
              <option value="Douglas">Douglas</option>
              <option value="Anna">Anna</option>
            </select>
          </div>
          <div>
            <label>📅 Dia de vencimento <span style={{ fontWeight: 400, color: "#9CA3AF" }}>(opcional)</span></label>
            <input className="input-field" type="number" min="1" max="31" placeholder="Ex: 10" value={form.dueDay} onChange={e => set("dueDay", e.target.value)} />
          </div>
          <button className="btn-primary" onClick={submit}>Adicionar Conta</button>
        </div>
      </div>
    </div>
  );
}
