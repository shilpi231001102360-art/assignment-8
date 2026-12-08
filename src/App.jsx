import { useEffect, useMemo, useState } from "react";
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend,
  LineChart, Line
} from "recharts";

import {
  Wallet, TrendingUp, TrendingDown, Plus, Trash2,
  Search, Download, CalendarDays, Receipt
} from "lucide-react";

import "./App.css";

const EXPENSE_CATEGORIES = [
  "Food", "Transport", "Shopping", "Bills",
  "Entertainment", "Health", "Education", "Other"
];

const INCOME_CATEGORIES = [
  "Salary", "Freelance", "Business", "Investment", "Other"
];

const COLORS = [
  "#7657F6", "#F59E0B", "#10B981",
  "#EC4899", "#38BDF8", "#F97316", "#64748B", "#A855F7"
];

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const currentMonth = today().slice(0, 7);

const formatMoney = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2
  }).format(amount);

const demoData = [
  {
    id: 1,
    title: "Monthly Salary",
    amount: 35000,
    type: "income",
    category: "Salary",
    date: today()
  },
  {
    id: 2,
    title: "Grocery Shopping",
    amount: 2500,
    type: "expense",
    category: "Food",
    date: today()
  },
  {
    id: 3,
    title: "Travel",
    amount: 1200,
    type: "expense",
    category: "Transport",
    date: today()
  },
  {
    id: 4,
    title: "Online Shopping",
    amount: 1800,
    type: "expense",
    category: "Shopping",
    date: today()
  },
  {
    id: 5,
    title: "Freelance Project",
    amount: 5000,
    type: "income",
    category: "Freelance",
    date: today()
  }
];

function App() {
  // LOAD DATA
  const [transactions, setTransactions] = useState(() => {
    try {
      const saved = localStorage.getItem("fintrack_transactions");
      if (saved === null) return demoData;

      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed : demoData;
    } catch {
      return demoData;
    }
  });

  // FORM
  const [form, setForm] = useState({
    title: "",
    amount: "",
    type: "expense",
    category: "Food",
    date: today()
  });

  // FILTERS
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);

  const [error, setError] = useState("");

  // SAVE DATA
  useEffect(() => {
    localStorage.setItem(
      "fintrack_transactions",
      JSON.stringify(transactions)
    );
  }, [transactions]);

  // CHANGE TYPE
  const handleTypeChange = (type) => {
    setForm(prev => ({
      ...prev,
      type,
      category: type === "income" ? "Salary" : "Food"
    }));
  };

  // MONTH FILTER
  const monthlyTransactions = useMemo(() => {
    return transactions.filter(t =>
      selectedMonth === "" || t.date.startsWith(selectedMonth)
    );
  }, [transactions, selectedMonth]);

  // SUMMARY
  const income = monthlyTransactions
    .filter(t => t.type === "income")
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const expense = monthlyTransactions
    .filter(t => t.type === "expense")
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const balance = income - expense;

  // ADD TRANSACTION
  const handleAdd = (e) => {
    e.preventDefault();
    setError("");

    const amount = Number(form.amount);

    if (!form.title.trim()) {
      setError("Please enter transaction title.");
      return;
    }

    if (!form.amount || !Number.isFinite(amount) || amount <= 0) {
      setError("Please enter a valid amount greater than zero.");
      return;
    }

    if (!form.date) {
      setError("Please select a date.");
      return;
    }

    const newTransaction = {
      ...form,
      id: Date.now() + Math.random(),
      title: form.title.trim(),
      amount
    };

    setTransactions(prev => [newTransaction, ...prev]);

    setSelectedMonth(form.date.slice(0, 7));

    setForm({
      title: "",
      amount: "",
      type: "expense",
      category: "Food",
      date: today()
    });

    setSearch("");
    setCategoryFilter("All");
    setTypeFilter("All");
  };

  // DELETE
  const handleDelete = (id) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this transaction?"
    );

    if (confirmDelete) {
      setTransactions(prev =>
        prev.filter(t => t.id !== id)
      );
    }
  };

  // SEARCH + FILTER
  const filteredTransactions = monthlyTransactions
    .filter(t =>
      t.title.toLowerCase().includes(search.toLowerCase()) ||
      t.category.toLowerCase().includes(search.toLowerCase())
    )
    .filter(t =>
      categoryFilter === "All" || t.category === categoryFilter
    )
    .filter(t =>
      typeFilter === "All" || t.type === typeFilter
    )
    .sort((a, b) => b.date.localeCompare(a.date));

  // PIE CHART
  const pieData = EXPENSE_CATEGORIES.map(category => ({
    name: category,
    value: monthlyTransactions
      .filter(t =>
        t.type === "expense" && t.category === category
      )
      .reduce((sum, t) => sum + Number(t.amount), 0)
  })).filter(item => item.value > 0);

  // BAR CHART
  const barData = [
    { name: "Income", amount: income },
    { name: "Expense", amount: expense }
  ];

  // LINE CHART
  const lineData = useMemo(() => {
    if (!selectedMonth) return [];

    const [year, month] = selectedMonth.split("-").map(Number);
    const days = new Date(year, month, 0).getDate();

    return Array.from({ length: days }, (_, i) => {
      const day = String(i + 1).padStart(2, "0");
      const date = `${selectedMonth}-${day}`;

      const total = monthlyTransactions
        .filter(t =>
          t.type === "expense" && t.date === date
        )
        .reduce((sum, t) => sum + Number(t.amount), 0);

      return {
        day: i + 1,
        expense: total
      };
    });
  }, [monthlyTransactions, selectedMonth]);

  // EXPORT CSV
  const exportCSV = () => {
    if (transactions.length === 0) {
      alert("No transactions available.");
      return;
    }

    const headers = [
      "Title", "Amount", "Type", "Category", "Date"
    ];

    const rows = transactions.map(t => [
      t.title, t.amount, t.type, t.category, t.date
    ]);

    const escapeCSV = value =>
      `"${String(value).replace(/"/g, '""')}"`;

    const csv = [headers, ...rows]
      .map(row => row.map(escapeCSV).join(","))
      .join("\n");

    const blob = new Blob(
      ["\uFEFF" + csv],
      { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "expense-tracker-report.csv";

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  };

  return (
    <div className="app">

      {/* SIDEBAR */}

      <aside className="sidebar">

        <div className="brand">
          <div className="brand-icon">
            <Wallet />
          </div>
          <div>
            <h2>FinTrack</h2>
            <span>PERSONAL FINANCE</span>
          </div>
        </div>

        <p className="side-label">MENU</p>

        <div className="side-link active">
          <Wallet size={19} />
          Dashboard
        </div>

        <div className="side-link">
          <Receipt size={19} />
          Transactions
        </div>

        <p className="side-label">REPORTS</p>

        <div className="side-link">
          <TrendingUp size={19} />
          Analytics
        </div>

        <div className="sidebar-bottom">
          <div className="help-card">
            <h3>Smart Finance ✦</h3>
            <p>Track your money. Build better habits.</p>
          </div>
          <p className="sidebar-footer">© 2026 FinTrack</p>
        </div>

      </aside>

      {/* MAIN */}

      <main className="main">

        <header className="topbar">

          <div>
            <p className="eyebrow">OVERVIEW / DASHBOARD</p>
            <h1>Expense Dashboard</h1>
            <p className="welcome">
              Welcome back! Here's your financial overview.
            </p>
          </div>

          <div className="top-actions">

            <div className="date-display">
              <CalendarDays size={17} />
              {today()}
            </div>

            <button className="export-btn" onClick={exportCSV}>
              <Download size={17} />
              Export CSV
            </button>

          </div>

        </header>

        {/* SUMMARY */}

        <section className="summary-grid">

          <div className="summary-card balance-card">
            <div className="card-top">
              <span>Total Balance</span>
              <Wallet />
            </div>

            <h2>{formatMoney(balance)}</h2>
            <p>Income minus expenses</p>
          </div>

          <div className="summary-card">
            <div className="card-top">
              <span>Total Income</span>
              <TrendingUp className="green-text" />
            </div>

            <h2 className="green-text">
              {formatMoney(income)}
            </h2>

            <p>Monthly earnings</p>
          </div>

          <div className="summary-card">
            <div className="card-top">
              <span>Total Expenses</span>
              <TrendingDown className="orange-text" />
            </div>

            <h2 className="orange-text">
              {formatMoney(expense)}
            </h2>

            <p>Monthly spending</p>
          </div>

          <div className="summary-card">
            <div className="card-top">
              <span>Transactions</span>
              <Receipt />
            </div>

            <h2>{monthlyTransactions.length}</h2>
            <p>Total transactions this month</p>
          </div>

        </section>

        {/* CHARTS */}

        <section className="charts-grid">

          <div className="panel">

            <div className="panel-heading">
              <div>
                <h3>Income vs Expense</h3>
                <p>Monthly financial comparison</p>
              </div>
            </div>

            <div className="chart-area">

              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData}>

                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                  />

                  <XAxis dataKey="name" />
                  <YAxis />

                  <Tooltip
                    formatter={value => formatMoney(value)}
                  />

                  <Bar
                    dataKey="amount"
                    name="Amount"
                    radius={[8, 8, 0, 0]}
                  >
                    <Cell fill="#10B981" />
                    <Cell fill="#F59E0B" />
                  </Bar>

                </BarChart>
              </ResponsiveContainer>

            </div>

          </div>

          <div className="panel">

            <div className="panel-heading">
              <div>
                <h3>Expenses by Category</h3>
                <p>Category-wise breakdown</p>
              </div>
            </div>

            <div className="chart-area">

              {pieData.length > 0 ? (

                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>

                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={55}
                      outerRadius={90}
                      paddingAngle={4}
                    >
                      {pieData.map((entry, index) => (
                        <Cell
                          key={entry.name}
                          fill={COLORS[index % COLORS.length]}
                        />
                      ))}
                    </Pie>

                    <Tooltip
                      formatter={value => formatMoney(value)}
                    />

                    <Legend />

                  </PieChart>
                </ResponsiveContainer>

              ) : (
                <div className="empty-chart">
                  No expense data available
                </div>
              )}

            </div>

          </div>

        </section>

        {/* LINE CHART */}

        <section className="panel trend-panel">

          <div className="panel-heading">
            <div>
              <h3>Daily Expense Trend</h3>
              <p>Daily spending analysis</p>
            </div>
          </div>

          <div className="trend-chart">

            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={lineData}>

                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                />

                <XAxis dataKey="day" />
                <YAxis />

                <Tooltip
                  formatter={value => formatMoney(value)}
                />

                <Line
                  type="monotone"
                  dataKey="expense"
                  name="Daily Expense"
                  stroke="#7657F6"
                  strokeWidth={3}
                  dot={false}
                  activeDot={{ r: 6 }}
                />

              </LineChart>
            </ResponsiveContainer>

          </div>

        </section>

        {/* FORM + TRANSACTIONS */}

        <section className="content-grid">

          {/* ADD FORM */}

          <div className="panel form-panel">

            <div className="panel-heading">
              <div>
                <h3>Add Transaction</h3>
                <p>Record your income or expenses</p>
              </div>

              <Plus />
            </div>

            <form onSubmit={handleAdd}>

              <label>Transaction Title</label>

              <input
                type="text"
                placeholder="Enter transaction name"
                value={form.title}
                onChange={e =>
                  setForm({ ...form, title: e.target.value })
                }
              />

              <label>Amount (₹)</label>

              <input
                type="number"
                placeholder="Enter amount"
                min="0.01"
                step="0.01"
                value={form.amount}
                onChange={e =>
                  setForm({ ...form, amount: e.target.value })
                }
              />

              <label>Transaction Type</label>

              <select
                value={form.type}
                onChange={e => handleTypeChange(e.target.value)}
              >
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </select>

              <label>Category</label>

              <select
                value={form.category}
                onChange={e =>
                  setForm({ ...form, category: e.target.value })
                }
              >

                {(form.type === "expense"
                  ? EXPENSE_CATEGORIES
                  : INCOME_CATEGORIES
                ).map(category => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}

              </select>

              <label>Date</label>

              <input
                type="date"
                value={form.date}
                onChange={e =>
                  setForm({ ...form, date: e.target.value })
                }
              />

              {error && (
                <p className="error-message">{error}</p>
              )}

              <button type="submit" className="submit-btn">
                <Plus size={18} />
                Add Transaction
              </button>

            </form>

          </div>

          {/* TRANSACTION LIST */}

          <div className="panel transactions-panel">

            <div className="panel-heading">

              <div>
                <h3>Recent Transactions</h3>
                <p>Manage your financial activity</p>
              </div>

              <span className="count-badge">
                {filteredTransactions.length} items
              </span>

            </div>

            {/* SEARCH */}

            <div className="filter-row">

              <div className="search-box">

                <Search size={17} />

                <input
                  type="search"
                  placeholder="Search transactions..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />

              </div>

              {/* CATEGORY FILTER */}

              <select
                className="filter-select"
                value={categoryFilter}
                onChange={e =>
                  setCategoryFilter(e.target.value)
                }
              >

                <option value="All">All Categories</option>

                {[...new Set([
                  ...EXPENSE_CATEGORIES,
                  ...INCOME_CATEGORIES
                ])].map(category => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}

              </select>

            </div>

            {/* TYPE FILTER */}

            <div className="filter-row">

              <select
                className="filter-select full-filter"
                value={typeFilter}
                onChange={e => setTypeFilter(e.target.value)}
              >
                <option value="All">All Transactions</option>
                <option value="income">Income Only</option>
                <option value="expense">Expense Only</option>
              </select>

            </div>

            {/* MONTH FILTER */}

            <div className="month-filter">

              <CalendarDays size={17} />

              <input
                type="month"
                value={selectedMonth}
                onChange={e =>
                  setSelectedMonth(e.target.value)
                }
              />

              <button
                type="button"
                onClick={() => setSelectedMonth(currentMonth)}
              >
                Current Month
              </button>

            </div>

            {/* LIST */}

            <div className="transaction-list">

              {filteredTransactions.length > 0 ? (

                filteredTransactions.map(t => (

                  <div className="transaction-item" key={t.id}>

                    <div className={`transaction-icon ${t.type}`}>
                      {t.type === "income"
                        ? <TrendingUp />
                        : <Receipt />
                      }
                    </div>

                    <div className="transaction-info">

                      <strong>{t.title}</strong>

                      <span>
                        {t.category} · {t.date}
                      </span>

                    </div>

                    <div className="transaction-right">

                      <strong className={
                        t.type === "income"
                          ? "green-text"
                          : "orange-text"
                      }>
                        {t.type === "income" ? "+" : "-"}
                        {formatMoney(t.amount)}
                      </strong>

                      <button
                        type="button"
                        className="delete-btn"
                        onClick={() => handleDelete(t.id)}
                        title="Delete"
                      >
                        <Trash2 size={16} />
                      </button>

                    </div>

                  </div>

                ))

              ) : (

                <div className="empty-list">
                  <Receipt size={35} />
                  <h3>No Transactions Found</h3>
                  <p>Try changing your search or filters.</p>
                </div>

              )}

            </div>

          </div>

        </section>

        <footer className="footer">
          <span>FinTrack © 2026</span>
          <span>Personal Finance Dashboard</span>
        </footer>

      </main>

    </div>
  );
}

export default App;