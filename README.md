<p>
<picture>
  <source media="(max-width: 640px)" srcset="profile/hero-mobile.svg">
  <img src="profile/hero.svg" width="100%" alt="Abhinav Kashyap, AI Engineer. Held-out test results, December 2026: Invoice Desk 67 of 70 invoices, Deskhand 19 of 20 support tickets, Grid Demand 14 of 16 data questions, Nyaya-RAG 73 of 100 legal questions with the right section in the first five.">
</picture>
</p>

I'm an AI Engineer at [Neurvyn](https://neurvyn.in/) in Pune, India. I build AI agents and RAG search, along with the tests that show where they fail.

I like work where a wrong answer costs something: paying an invoice, refunding a customer, quoting the law. The model reads and proposes, tested code decides, and a person approves what matters.

B.Tech CSE (AI & ML)

**[LinkedIn](https://www.linkedin.com/in/abhinav-kashyap-273a00249/)** · **[X](https://x.com/abhinav_2155)** · **[Email](mailto:abhinavk2155@gmail.com)**

## Projects

<table>
<tr>
<td width="50%" valign="top">
<a href="https://invoice-exception-desk.onrender.com"><img src="profile/shots/invoice-desk.jpg" alt="Invoice Exception Desk: an invoice held because its bank account is not the one on record"></a>
<h3>Invoice Exception Desk</h3>
<p>Reads supplier invoices, checks them against the ERP and approves the clean ones. The rest go to a person with the reason. None of the 40 problem invoices in the held-out test got through.</p>
<p><a href="https://invoice-exception-desk.onrender.com">Live demo</a> · <a href="https://github.com/AbhinavKashyap-21/invoice-exception-desk">Code</a> · <a href="https://github.com/AbhinavKashyap-21/invoice-exception-desk/blob/main/docs/SYSTEM_DESIGN.md">System design</a> · <a href="https://abhinav-portfolio-henna.vercel.app/crafts/invoice-desk.mp4">22-second video</a></p>
</td>
<td width="50%" valign="top">
<a href="https://github.com/AbhinavKashyap-21/desk-hand"><img src="profile/shots/deskhand.jpg" alt="Deskhand: a support ticket with a proposed 14 dollar refund waiting for approval"></a>
<h3>Deskhand</h3>
<p>An agent for support tickets. It looks up the order and the policies, then proposes one action, such as a refund. Rules check it and a person approves it. No wrong payouts across all 50 test tickets.</p>
<p><a href="https://github.com/AbhinavKashyap-21/desk-hand">Code</a> · <a href="https://github.com/AbhinavKashyap-21/desk-hand#design-decisions">Design decisions</a> · <a href="https://abhinav-portfolio-henna.vercel.app/crafts/deskhand.mp4">21-second video</a></p>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<a href="https://grid-demand.streamlit.app"><img src="profile/shots/grid-demand.jpg" alt="Grid Demand Platform: hourly demand forecast for the PJM region with its 80% range and peak hour"></a>
<h3>Grid Demand Platform</h3>
<p>Forecasts the next day's electricity demand for five US grid regions on Databricks. An assistant answers questions about the data, and code checks the numbers in each answer before it is shown.</p>
<p><a href="https://grid-demand.streamlit.app">Live demo</a> · <a href="https://github.com/AbhinavKashyap-21/grid-demand-platform">Code</a> · <a href="https://abhinav-portfolio-henna.vercel.app/crafts/grid-demand.mp4">21-second video</a></p>
</td>
<td width="50%" valign="top">
<a href="https://nyaya-rag.vercel.app"><img src="profile/shots/nyaya-rag.jpg" alt="Nyaya-RAG: sections of Indian law found for a question about arrest without a warrant"></a>
<h3>Nyaya-RAG</h3>
<p>Finds the Indian law behind an everyday question and shows it word for word, with the old criminal codes mapped to the new ones. AI answers that cite a source the search didn't find are rejected.</p>
<p><a href="https://nyaya-rag.vercel.app">Live demo</a> · <a href="https://github.com/AbhinavKashyap-21/nyaya-rag">Code</a> · <a href="https://github.com/AbhinavKashyap-21/nyaya-rag/releases/download/demo-v2/nyaya-rag-film.mp4">66-second video</a></p>
</td>
</tr>
</table>

Full test results and their limits: [Invoice Desk](https://github.com/AbhinavKashyap-21/invoice-exception-desk#results-2026-12-22), [Deskhand](https://github.com/AbhinavKashyap-21/desk-hand#evaluation), [Grid Demand](https://github.com/AbhinavKashyap-21/grid-demand-platform#how-well-it-works), [Nyaya-RAG](https://github.com/AbhinavKashyap-21/nyaya-rag#how-good-is-the-search). The invoices and tickets are synthetic.

## How I work

- **The model never holds a dangerous tool.** Deskhand's agent can only propose. Its one way to act is to write a row for a person to review. [Design](https://github.com/AbhinavKashyap-21/desk-hand#design-decisions)
- **A worse prompt can't be merged.** Invoice Desk's CI replays recorded model answers and fails if the score drops. [The merge gate](https://github.com/AbhinavKashyap-21/invoice-exception-desk#a-worse-prompt-cannot-be-merged)
- **A crash can't pay twice.** I stopped its worker at each of seven steps and killed others at random. Nothing was lost or posted twice. [Crash tests](https://github.com/AbhinavKashyap-21/invoice-exception-desk#safe-to-kill)
- **If a test is too easy, I rewrite it.** A keyword baseline scored 90% on my first Deskhand test set. I reworded 18 tickets to sound like real customers and it dropped to 62%. The agent scores 96%. [Evaluation](https://github.com/AbhinavKashyap-21/desk-hand#evaluation)

## Skills

- **Language models and agents:** Gemini, Claude, Ollama, Databricks model serving, Google ADK, Langfuse
- **Machine learning:** PyTorch, TensorFlow, scikit-learn, NumPy, pandas, Jupyter
- **Search and data:** ChromaDB, FastEmbed, SQLite, DuckDB, Databricks
- **Apps:** Python, FastAPI, TypeScript, React, Tailwind, Vite, Streamlit
- **Shipping:** Docker, GitHub Actions, pytest, Git, Linux, Render, Vercel

## Smaller tools

- [LLM Monitoring](https://github.com/AbhinavKashyap-21/LLM-Monitoring) shows the cost, latency and outcome of every LLM run on top of Langfuse, and sends alerts. [22-second video](https://abhinav-portfolio-henna.vercel.app/crafts/llm-monitoring.mp4)
- [Workspace Automation](https://github.com/AbhinavKashyap-21/workspace-automation) runs a script on a Windows laptop from your phone, then locks the laptop.
