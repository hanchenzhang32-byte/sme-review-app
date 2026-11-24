-- Tables for the review app. Loaded into PGlite (Postgres running in WebAssembly) by scripts/seed.ts.

-- One row per filing: this year's and last year's balance sheet, plus the model's risk score
CREATE TABLE companies (
    filing_id                  integer PRIMARY KEY,
    company_number             char(8) NOT NULL,
    name                       text NOT NULL,
    sector                     text NOT NULL,
    incorporation_date         date,
    account_category           text,
    period_end                 date NOT NULL,
    prior_period_end           date NOT NULL,
    cash                       double precision,
    current_assets             double precision,
    fixed_assets               double precision,
    creditors_within_1y        double precision,
    creditors_after_1y         double precision,
    net_current_assets         double precision,
    net_assets_as_filed        double precision,
    net_assets                 double precision,   -- after the sign fix
    prior_cash                 double precision,
    prior_current_assets       double precision,
    prior_fixed_assets         double precision,
    prior_creditors_within_1y  double precision,
    prior_creditors_after_1y   double precision,
    prior_net_current_assets   double precision,
    prior_net_assets           double precision,
    risk_score                 double precision NOT NULL CHECK (risk_score BETWEEN 0 AND 1),
    risk_percentile            double precision NOT NULL CHECK (risk_percentile BETWEEN 0 AND 100)
);
CREATE INDEX companies_number_idx ON companies (company_number);
CREATE INDEX companies_risk_idx ON companies (risk_percentile DESC);

CREATE TABLE data_issues (
    issue_id    serial PRIMARY KEY,
    filing_id   integer NOT NULL REFERENCES companies (filing_id),
    check_name  text NOT NULL,
    detail      text
);
CREATE INDEX data_issues_filing_idx ON data_issues (filing_id);

-- Tag mappings the LLM suggested that a person should check
CREATE TABLE review_items (
    item_id      serial PRIMARY KEY,
    tag          text NOT NULL,
    dimensions   text NOT NULL DEFAULT '',
    facts        integer NOT NULL CHECK (facts >= 0),
    llm_label    text NOT NULL,
    confidence   real NOT NULL CHECK (confidence BETWEEN 0 AND 1),
    rule_label   text,
    status       text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'reviewed')),
    final_label  text,
    UNIQUE (tag, dimensions)
);

-- Audit log: every decision is kept, nothing is overwritten
CREATE TABLE mapping_reviews (
    review_id   serial PRIMARY KEY,
    item_id     integer NOT NULL REFERENCES review_items (item_id),
    decision    text NOT NULL CHECK (decision IN ('confirmed', 'corrected')),
    old_label   text NOT NULL,
    new_label   text NOT NULL,
    reviewer    text NOT NULL,
    note        text,
    created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX mapping_reviews_item_idx ON mapping_reviews (item_id);
