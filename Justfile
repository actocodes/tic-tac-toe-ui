set dotenv-load

dev:
	docker compose up --build

prep:
	pnpm install

test:
	pnpm test

lint:
	pnpm run lint
	pnpm run typecheck

run:
	pnpm run build && ENVIRONMENT=production pnpm run start

clean:
	docker compose down -v
