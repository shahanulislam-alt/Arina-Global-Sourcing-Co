CREATE TABLE IF NOT EXISTS mailbox_login_aliases (login_email TEXT PRIMARY KEY, mailbox TEXT NOT NULL REFERENCES mailboxes(address));
INSERT OR IGNORE INTO mailbox_login_aliases(login_email,mailbox) VALUES ('arinaglobaladmin@gmail.com','shahanul@arinaglobalsourcing.com');
