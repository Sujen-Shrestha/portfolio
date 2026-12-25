# The race server on the home machine

`npm run deploy` copies the site and the race server. What follows is needed **once**, and asks for
the server's password:

    ssh -t knightmare@192.168.1.152 'sudo sh sadak-raja/setup.sh'

It starts one container, `sadak-raja`, which can be reached only from the machine itself, can write
nothing and sees only its own folder; and it adds one part to the site's nginx file that leads
`/play` there. The file as it was is kept beside it, ending in `.before-sadak-raja`. The Cloudflare
tunnel needs no change.

- **New version:** `npm run deploy`. The server notices the new file, lets races finish (ten minutes
  at most) and starts afresh. Solo play is never touched.
- **More rooms:** the limit is 20 (160 people). On this machine 20 full rooms ran without a stall; 40
  used more than a whole core, began to slow and reached 86 °C. To change it, run the command again
  with `sudo MAX_ROOMS=30 sh sadak-raja/setup.sh`; races under way are cut off.
- **What it says:** `sudo docker logs sadak-raja`. How busy it is: `curl localhost:8090/health`
- **Undo all of it:** `sudo docker rm -f sadak-raja`, take the `/play` part out of
  `/etc/nginx/sites-available/portfolio`, and `sudo systemctl reload nginx`. The site then says the
  race server can't be reached; solo works as before.
