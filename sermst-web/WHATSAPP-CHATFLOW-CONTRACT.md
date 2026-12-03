# Atribuição de conversas iniciadas pelo site

## Fluxo

O Site guarda no navegador somente os parâmetros de campanha permitidos, a rota de entrada e os dados do primeiro e do último toque. No clique, envia um evento para `POST /api/whatsapp/click` sem acrescentar UTMs ao endereço do WhatsApp. O texto de saudação e os botões continuam abrindo o WhatsApp sem aguardar o registro da atribuição.

A captura fica desligada por padrão. Com `NEXT_PUBLIC_WHATSAPP_ATTRIBUTION_CAPTURE_ENABLED=true` no build, o navegador passa a registrar e enviar os eventos. O marcador invisível permanece desligado até o ChatFlow em produção removê-lo corretamente da primeira mensagem.

A rota do Site valida origem, formato e tamanho do evento. Também exige que o limite de chamadas do gateway esteja configurado antes de encaminhar qualquer evento. Falha na atribuição não impede que o usuário abra o WhatsApp.

## Site → ChatFlow

O receptor do ChatFlow é `POST /api/whatsapp/attribution/click`. Configure `CHATFLOW_ATTRIBUTION_ENDPOINT` no ambiente server-side do Site. Prefira o hostname privado do serviço Easypanel quando Site e ChatFlow estiverem na mesma rede de projeto, por exemplo `http://<projeto>_<servico>:<porta>/api/whatsapp/attribution/click`. O Site só aceita HTTP para hostname interno de serviço sem pontos e sem credenciais; endpoints públicos precisam usar HTTPS. Não exponha a porta interna da API na VPS.

O Site mantém a chave privada Ed25519 em `WHATSAPP_ATTRIBUTION_KEY_STORE_DIR`, montado em volume persistente do Easypanel. O arquivo é criado automaticamente, com permissão restrita, e a chave gira a cada 90 dias. A chave pública anterior fica publicada por 15 minutos para concluir eventos em andamento. O ChatFlow busca as chaves públicas no endpoint `https://sermst.com.br/.well-known/chatflow-attribution-jwks.json`; um `kid` novo força a atualização do JWKS. A rotação normal não exige editar `.env`, coordenar segredos ou redeployar o ChatFlow.

O volume precisa sobreviver a redeploys e ser compartilhado por todas as réplicas do Site. Se o Easypanel não oferecer volume compartilhado, mantenha uma réplica do Site para que todas as instâncias usem a mesma chave.

O evento é assinado sobre os bytes UTF-8 exatos do JSON enviado:

```text
timestamp = Unix time em segundos
signed_message = timestamp + "." + corpo JSON UTF-8 exato
signature = base64url(Ed25519_sign(chave_privada_atual, signed_message))
key_id = SHA-256(chave_pública_raw)[0:32 caracteres hexadecimais]
```

Cabeçalhos:

```text
X-Site-Timestamp: <timestamp>
X-Site-Key-Id: <kid da chave Ed25519>
X-Site-Signature: v2=<assinatura Ed25519 em base64url>
Idempotency-Key: <click_id UUID v4>
```

O ChatFlow aceita timestamp com diferença máxima de cinco minutos, valida o `kid` contra o hash da chave pública, aceita somente JWK Ed25519 pública e deduplica pelo `click_id`. Os dados de atribuição são retornados apenas em ticket autorizado; o JWKS expõe somente chaves públicas.

## Rede e proxy

A conexão interna Site → ChatFlow pode usar o hostname privado do Easypanel; esse tráfego não precisa passar pela Cloudflare. O Traefik do Easypanel continua sendo o reverse proxy público existente para publicar o Site e servir HTTPS. Não é necessário instalar outro proxy.

A rota pública `POST /api/whatsapp/click` precisa de limite no gateway: 60 chamadas por minuto, rajada de 20, corpo máximo de 8 KiB e excesso com HTTP 429. A porta 3000 do Site deve aceitar conexões somente do Traefik, sem acesso público direto.

A configuração do gateway observada atualmente usa o middleware `sermst-click-cloudflare-only`, com uma lista estática de faixas da Cloudflare, e `sermst-whatsapp-click-limit`, que usa `CF-Connecting-IP`. Essa dependência é frágil: uma faixa nova pode ser bloqueada, e o cabeçalho só é confiável quando a origem aceita tráfego exclusivamente da Cloudflare. Mantenha `WHATSAPP_CLICK_GATEWAY_RATE_LIMIT_CONFIGURED=false` até substituir e validar essa configuração.

A Cloudflare não é necessária para o fluxo de atribuição. Para eliminar a dependência de faixas rotativas da Cloudflare, a opção direta é usar DNS-only para o domínio do Site e configurar o Traefik para limitar pelo endereço da conexão (`RemoteAddr`), sem `CF-Connecting-IP) nem allowlist da Cloudflare. Antes de mudar o DNS, valide que o Traefik atende HTTPS diretamente com certificado válido e que o firewall deixa públicos apenas os ports necessários. DNS-only também remove a proteção de proxy/CDN/WAF da Cloudflare para esses domínios; confirme esse efeito antes da mudança.

Se a Cloudflare continuar como proxy do domínio, a origem precisa confiar nela de forma segura e manter as faixas oficiais sincronizadas automaticamente. Uma allowlist estática não atende ao requisito de rotação sem intervenção manual.
## Variáveis do Site

```env
CHATFLOW_ATTRIBUTION_ENDPOINT=
WHATSAPP_ATTRIBUTION_KEY_STORE_DIR=/app/data/whatsapp-attribution
WHATSAPP_CLICK_GATEWAY_RATE_LIMIT_CONFIGURED=false
NEXT_PUBLIC_WHATSAPP_ATTRIBUTION_CAPTURE_ENABLED=false
NEXT_PUBLIC_WHATSAPP_CORRELATION_MARKER_ENABLED=false
```

No Easypanel, monte um volume persistente em `/app/data/whatsapp-attribution`. Não reutilize o diretório de chave em outro serviço. A flag pública de captura é incorporada no build; as demais variáveis são lidas no servidor.

## Evento e retenção

O corpo contém `schema_version`, `event`, `click_id`, `occurred_at`, `button_id`, `entry_page`, `click_page` e os toques `first_touch` e `last_touch`, cada qual limitado a `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term` e `origem`. O limite é 8 KiB.

O ChatFlow armazena a atribuição por 90 dias por padrão, associa-a à mensagem recebida pelo marcador invisível e expõe os campos na tela do ticket somente a quem já tem permissão para ver o ticket. O marcador continua desativado até a extração e a exibição serem validadas em produção.

## Ativação

1. Publique o ChatFlow com suporte Ed25519 e configure `SITE_ATTRIBUTION_JWKS_URL` para o endpoint público do Site.
2. Publique o Site com o receptor, o endpoint JWKS e o volume persistente montado.
3. Configure o endpoint interno do ChatFlow e valide uma chamada assinada sem habilitar captura pública.
4. Valide o limite da rota pública no gateway e só então defina `WHATSAPP_CLICK_GATEWAY_RATE_LIMIT_CONFIGURED=true`.
5. Ative a captura no build do Site. Mantenha o marcador desligado até o ChatFlow implantado extrair e remover o marcador.
6. Faça um teste real com número de teste e confirme a atribuição no ticket e na tela.