# Atribuição de conversas iniciadas pelo Site SERMST

## Fluxo

O Site guarda no navegador os parâmetros de campanha permitidos, a rota de entrada e os dados do primeiro e do último toque. No clique, envia o evento de atribuição em paralelo à abertura do WhatsApp. Nenhuma UTM é acrescentada à URL do WhatsApp.

A captura no navegador continua controlada por `NEXT_PUBLIC_WHATSAPP_ATTRIBUTION_CAPTURE_ENABLED`. Falhas no endpoint não impedem a abertura do WhatsApp.

## Site → ChatFlow e rotação automática

O Site encaminha `POST /api/whatsapp/attribution/click` assinado com Ed25519. O receptor ChatFlow valida a assinatura com o JWKS público de `https://sermst.com.br/.well-known/chatflow-attribution-jwks.json`. A chave privada fica em volume persistente do Easypanel, configurado em `WHATSAPP_ATTRIBUTION_KEY_STORE_DIR=/app/data/whatsapp-attribution`.

O Site gira a chave automaticamente a cada 90 dias e publica a chave anterior por 15 minutos. Quando recebe um `kid` novo, o ChatFlow atualiza o JWKS sem troca de segredo nem redeploy. O volume precisa sobreviver a reinícios e deploys. Se não houver volume compartilhado entre réplicas, mantenha somente uma réplica do Site.

A rede privada foi validada a partir do container Site: `chatflow_api` resolve e aceita conexão TCP na porta 3333. O Easypanel está preparado com `CHATFLOW_ATTRIBUTION_ENDPOINT=http://chatflow_api:3333/api/whatsapp/attribution/click`. A `main` atual do Site envia HMAC v1 e exige HTTPS para o destino, portanto não funciona com esse endpoint HTTP interno; a branch deste PR acrescenta CORS para o hostname `click` e permite HTTP somente para o hostname privado do Easypanel, assinando Ed25519 v2. O ChatFlow `main` ainda verifica HMAC v1; o PR ChatFlow #3 adiciona o verificador Ed25519/JWKS. Publique o ChatFlow primeiro e o Site depois. Um GET no receptor do ChatFlow retorna 404 porque ele é POST-only; isso não indica que a rota esteja ausente. Não publique a porta 3333.

## Entrada do clique sem allowlist de IP Cloudflare

Use o hostname exclusivo `click.sermst.com.br` por Cloudflare Tunnel, roteando somente `/api/whatsapp/click` para o serviço Site, protocolo HTTP interno e porta interna 80 do serviço Easypanel `site-sermst_site`. Configure no build do Site:

```env
NEXT_PUBLIC_WHATSAPP_CLICK_ENDPOINT=https://click.sermst.com.br/api/whatsapp/click
```

Configure no ambiente server-side `WHATSAPP_CLICK_INGRESS_HOST=click.sermst.com.br`. O endpoint aceita somente as origens exatas `https://sermst.com.br` e `https://www.sermst.com.br` nesse host e não envia cookies. Isso permite o preflight CORS necessário ao navegador e bloqueia chamadas vindas de outras origens.

Cloudflare criou o CNAME de `click.sermst.com.br` para o hostname estável do Tunnel (`964e933d-3f8e-44b5-a24c-72b269d8e063.cfargotunnel.com`) e a rota pública única `/api/whatsapp/click` aponta para `http://site-sermst_site:80?easypanel`. O Tunnel está íntegro com uma réplica ativa. `cloudflared` inicia conexões de saída; a mudança do IP público do VPS não exige trocar esse CNAME nem manter allowlist dos IPs de entrada da Cloudflare. O Cloudflare documenta reconexões com backoff quando a conexão falha e fallback HTTP/2 quando QUIC não conecta; isso depende de a saída da VPS continuar liberada na porta 7844. A configuração evita dependência de IP fixo, mas uma indisponibilidade da VPS ou do único conector interrompe o endpoint até o serviço se recuperar; alta disponibilidade contra falha de host exige outro host. Mantenha os registros e proxies atuais de `sermst.com.br` e `www.sermst.com.br` como estão.

O Tunnel não passa pelo middleware Traefik da rota pública, então a borda Cloudflare precisa limitar requisições. Em 2026-12-03, a zona `sermst.com.br` já tem uma regra ativa no plano Free para o caminho `/api/whatsapp/click`: 30 chamadas por IP em 10 segundos, ação Block por 10 segundos e resposta HTTP 429. Um teste de excesso observou HTTP 429; as chamadas GET restantes retornaram 405 porque a rota aceita apenas POST. O teste não criou mensagem nem ticket. O limite também poderá contar preflight OPTIONS e a Cloudflare pode aplicá-lo com atraso de alguns segundos, então essa proteção reduz abuso, mas não é uma contagem exata de transações.

Mantenha os middlewares e domínios atuais do Traefik para os sites. A nova rota usa somente o hostname e o caminho dedicados do Tunnel, sem alterar a rota principal. A regra Cloudflare continua configurada para 30 chamadas por IP em 10 segundos, com bloqueio por 10 segundos; o endpoint público respondeu HTTP 405 a um GET, como esperado para uma rota POST-only. Ainda falta validar o preflight CORS e um POST válido depois de publicar os PRs de Site e ChatFlow. O Tunnel atual está ativo; a flag `WHATSAPP_CLICK_GATEWAY_RATE_LIMIT_CONFIGURED` só representa a regra de borda já verificada. A porta pública 3000 permanece desnecessária: o Tunnel chega ao serviço do Easypanel na porta interna 80.

A zona atualmente mostra aviso de IP de origem parcialmente exposto por registros DNS-only de outros serviços. Este fluxo não altera esses registros; a mudança é limitada ao novo hostname `click`.

Referências: [Cloudflare Tunnel no Easypanel](https://easypanel.io/docs/guides/cloudflare-tunnel) · [regras de rate limiting da Cloudflare](https://developers.cloudflare.com/waf/rate-limiting-rules/).

## Evento e retenção

O evento contém somente `schema_version`, `event`, `click_id`, `occurred_at`, `button_id`, `entry_page`, `click_page` e os toques `first_touch` e `last_touch`. Cada toque permite `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term` e `origem`, limitados a 100 caracteres e sem campos livres de contato. O corpo máximo é 8 KiB.

O ChatFlow valida a assinatura, o timestamp e a deduplicação por `click_id`. Os dados só aparecem no painel de detalhes de tickets autorizados. A retenção padrão é 90 dias. O ChatFlow `main` já extrai o marcador invisível de mensagens de texto inbound e o remove do corpo exibido. A ligação do marcador ao evento de clique depende também de o evento estar persistido no ChatFlow; valide a associação em um ticket de teste antes da liberação geral.

## Ativação gradual

1. Publique o ChatFlow com suporte Ed25519 e configure `SITE_ATTRIBUTION_JWKS_URL`.
2. Monte o volume persistente do Site e publique a chave JWKS.
3. Confirme o endereço privado da API ou use HTTPS no endpoint do Easypanel.
4. O Tunnel e o limite Cloudflare já estão configurados, e o hostname dedicado respondeu HTTP 405 a um GET. Não recrie a rota. Depois dos deploys, valide o preflight CORS e um POST válido, sem mover nem alterar o domínio principal.
5. Configure o host e URL pública do clique, valide um ticket e a origem exibida na interface.
6. Depois da validação Ed25519, remova do Site e ChatFlow o segredo HMAC de migração que foi exposto anteriormente.
