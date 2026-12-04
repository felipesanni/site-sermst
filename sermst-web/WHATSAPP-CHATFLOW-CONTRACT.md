# Atribuição de conversas iniciadas pelo Site SERMST

## Fluxo

O Site guarda no navegador os parâmetros de campanha permitidos, a rota de entrada e os dados do primeiro e do último toque. No clique, envia o evento de atribuição em paralelo à abertura do WhatsApp. Nenhuma UTM é acrescentada à URL do WhatsApp.

A captura no navegador continua controlada por `NEXT_PUBLIC_WHATSAPP_ATTRIBUTION_CAPTURE_ENABLED`. Falhas no endpoint não impedem a abertura do WhatsApp.

## Site → ChatFlow e rotação automática

O Site encaminha `POST /api/whatsapp/attribution/click` assinado com Ed25519. O receptor ChatFlow valida a assinatura com o JWKS público de `https://sermst.com.br/.well-known/chatflow-attribution-jwks.json`. A chave privada fica em volume persistente do Easypanel, configurado em `WHATSAPP_ATTRIBUTION_KEY_STORE_DIR=/app/data/whatsapp-attribution`.

O Site gira a chave automaticamente a cada 90 dias e publica a chave anterior por 15 minutos. Quando recebe um `kid` novo, o ChatFlow atualiza o JWKS sem troca de segredo nem redeploy. O volume precisa sobreviver a reinícios e deploys. Se não houver volume compartilhado entre réplicas, mantenha somente uma réplica do Site.

A rede privada usa o nome estável do serviço Easypanel `chatflow_api` na porta 3333. A `main` atual do Site assina eventos com Ed25519 v2 e a `main` do ChatFlow valida a assinatura pelo JWKS; HMAC v1 é somente compatibilidade de migração. A rotação Ed25519 é automática e não exige trocar segredo, atualizar IP ou fazer deploy coordenado. Um POST assinado de diagnóstico foi aceito com HTTP 202; ainda é preciso confirmar o preflight do navegador e a associação de uma mensagem real ao ticket. Não publique a porta 3333.

## Entrada do clique sem allowlist de IP Cloudflare

Use o hostname exclusivo `click.sermst.com.br` por Cloudflare Tunnel, roteando somente `/api/whatsapp/click` para o serviço Site, protocolo HTTP interno e porta interna 80 do serviço Easypanel `site-sermst_site`. Configure no build do Site:

```env
NEXT_PUBLIC_WHATSAPP_CLICK_ENDPOINT=https://click.sermst.com.br/api/whatsapp/click
```

Configure no ambiente server-side `WHATSAPP_CLICK_INGRESS_HOST=click.sermst.com.br`. O endpoint aceita somente as origens exatas `https://sermst.com.br` e `https://www.sermst.com.br` nesse host e não envia cookies. Isso permite o preflight CORS necessário ao navegador e bloqueia chamadas vindas de outras origens.

Cloudflare criou o CNAME de `click.sermst.com.br` para o hostname estável do Tunnel (`964e933d-3f8e-44b5-a24c-72b269d8e063.cfargotunnel.com`) e a rota pública única `/api/whatsapp/click` aponta para `http://site-sermst_site:80?easypanel`. O Tunnel está íntegro com uma réplica ativa. `cloudflared` inicia conexões de saída; a mudança do IP público do VPS não exige trocar esse CNAME nem manter allowlist dos IPs de entrada da Cloudflare. O Cloudflare documenta reconexões com backoff quando a conexão falha e fallback HTTP/2 quando QUIC não conecta; isso depende de a saída da VPS continuar liberada na porta 7844. A configuração evita dependência de IP fixo, mas uma indisponibilidade da VPS ou do único conector interrompe o endpoint até o serviço se recuperar; alta disponibilidade contra falha de host exige outro host. Mantenha os registros e proxies atuais de `sermst.com.br` e `www.sermst.com.br` como estão.

O Tunnel não passa pelo middleware Traefik da rota pública, então a borda Cloudflare precisa limitar requisições. Em 2026-12-03, a zona `sermst.com.br` já tem uma regra ativa no plano Free para o caminho `/api/whatsapp/click`: 30 chamadas por IP em 10 segundos, ação Block por 10 segundos e resposta HTTP 429. Um teste de excesso observou HTTP 429; as chamadas GET restantes retornaram 405 porque a rota aceita apenas POST. O teste não criou mensagem nem ticket. O limite também poderá contar preflight OPTIONS e a Cloudflare pode aplicá-lo com atraso de alguns segundos, então essa proteção reduz abuso, mas não é uma contagem exata de transações.

Um POST assinado de diagnóstico já recebeu HTTP 202; confirme o preflight CORS e a associação com um ticket real depois de publicar a atualização do painel ChatFlow. A flag `WHATSAPP_CLICK_GATEWAY_RATE_LIMIT_CONFIGURED` representa somente a regra da borda já verificada. A porta pública 3000 permanece desnecessária: o Tunnel chega ao serviço Easypanel na porta interna 80.

A zona atualmente mostra aviso de IP de origem parcialmente exposto por registros DNS-only de outros serviços. Este fluxo não altera esses registros; a mudança é limitada ao novo hostname `click`.

Referências: [Cloudflare Tunnel no Easypanel](https://easypanel.io/docs/guides/cloudflare-tunnel) · [regras de rate limiting da Cloudflare](https://developers.cloudflare.com/waf/rate-limiting-rules/).

## Evento e retenção

O evento contém somente `schema_version`, `event`, `click_id`, `occurred_at`, `button_id`, `entry_page`, `click_page` e os toques `first_touch` e `last_touch`. Cada toque permite `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term` e `origem`, limitados a 100 caracteres e sem campos livres de contato. O corpo máximo é 8 KiB.

O ChatFlow extrai e remove o marcador invisível da mensagem inbound. A interface também precisa receber o evento de vínculo quando o ticket já está aberto; a atualização correspondente do ChatFlow faz a consulta do ticket novamente após a associação, sem reenviar a mensagem.

## Ativação gradual

1. O ChatFlow `main` já suporta Ed25519/JWKS. A atualização atual acrescenta o refresh do painel quando o vínculo é salvo; publique API e Web juntos.
2. Monte o volume persistente do Site e publique a chave JWKS.
3. Confirme o endereço privado da API ou use HTTPS no endpoint do Easypanel.
4. O Tunnel e o limite Cloudflare já estão configurados. Não recrie a rota nem mantenha allowlist estática de IPs Cloudflare; o hostname dedicado e o conector de saída evitam dependência dos IPs do VPS ou dos ranges de entrada. Após o deploy ChatFlow, valide CORS e um ticket de teste.
5. Configure o host e URL pública do clique, valide um ticket e a origem exibida na interface.
6. Depois da validação Ed25519, remova do Site e ChatFlow o segredo HMAC de migração que foi exposto anteriormente.
