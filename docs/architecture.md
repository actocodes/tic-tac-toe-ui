# tic-tac-toe-ui architecture

## Local runtime

Docker Compose runs the service. Development telemetry is disabled by the application, application logs go to stdout.

## Static frontend

Production builds emit static assets. Browser telemetry is initialized only
outside development and only when a Faro receiver URL is configured. The Faro
receiver should forward operational logs and traces to Loki and Tempo.
