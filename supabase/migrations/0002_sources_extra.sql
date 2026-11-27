-- Quellen: zusätzliche Arten (API, PDF) und Felder für Region, Sprachen, Prüfnotizen.
alter type kinderagenda.source_kind add value if not exists 'api';
alter type kinderagenda.source_kind add value if not exists 'pdf';
alter table kinderagenda.sources add column if not exists region text;      -- z. B. 'FR', 'TI', 'CH', 'Ostschweiz'
alter table kinderagenda.sources add column if not exists languages text[]; -- Sprachen der Quelle
alter table kinderagenda.sources add column if not exists notes text;       -- Prüfstand, Bedingungen
