#!/usr/bin/env bash
# Kunlik postni har kuni 10:00 (Toshkent vaqti) da Telegramga yuboradigan timer o'rnatadi.
# Ishlatish (serverda): sudo bash /opt/edutest/tools/post/ornatish_kunlik.sh
# Oldindan /etc/edutest.env ichida bo'lishi kerak: TG_BOT_TOKEN, SUPABASE_URL, SUPABASE_KEY, TG_USERS_TABLE, TG_USERS_COLUMN
set -e
DIR="/opt/edutest"; ENVF="/etc/edutest.env"; USR="edutest"
for k in TG_USERS_TABLE TG_USERS_COLUMN SUPABASE_URL SUPABASE_KEY TG_BOT_TOKEN; do grep -q "^${k}=" "$ENVF" || { echo "Xato: $ENVF ichiga ${k}=... qo'shing"; exit 1; }; done
"$DIR/.venv/bin/pip" install -q pillow
cat > /etc/systemd/system/edutest-post.service <<S
[Unit]
Description=EduTest: kunlik rasmli post (Telegram)
[Service]
Type=oneshot
User=${USR}
WorkingDirectory=${DIR}
EnvironmentFile=${ENVF}
ExecStart=${DIR}/.venv/bin/python tools/post/kunlik_post.py --telegram --hammaga --chiqish /tmp/edutest-post
S
cat > /etc/systemd/system/edutest-post.timer <<S
[Unit]
Description=EduTest: kunlik post 10:00 (Toshkent)
[Timer]
OnCalendar=*-*-* 10:00:00 Asia/Tashkent
Persistent=false
[Install]
WantedBy=timers.target
S
systemctl daemon-reload
systemctl enable --now edutest-post.timer
systemctl list-timers edutest-post.timer --no-pager
echo "Tayyor. Hozir sinash: sudo systemctl start edutest-post.service"
