# Atribuição de cliques de WhatsApp e contrato com o ChatFlow

## Estado atual

A captura de atribuição no navegador fica desativada por padrão e só é ligada no build com NEXT_PUBLIC_WHATSAPP_ATTRIBUTION_CAPTURE_ENABLED=true. Desativada, ela não lê nem grava a atribuição e remove o estado anterior do localStorage na próxima página visitada. Os botões continuam abrindo o WhatsApp normalmente.

Com a captura do navegador habilitada, o evento é enviado para /api/whatsapp/click. A rota só aceita eventos depois de o limite compartilhado do gateway/WAF ser aplicado e confirmado pela flag server-side WHATSAPP_CLICK_GATEWAY_RATE_LIMIT_CONFIGURED=true; até lá responde 503. O encaminhamento também depende de CHATFLOW_ATTRIBUTION_ENDPOINT e CHATFLOW_ATTRIBUTION_HMAC_SECRET. Se esses valores não estiverem configurados, a rota não encaminha o evento.

Nenhum endereço de produção do ChatFlow foi presumido. O marcador invisível continua desligado por padrão. Antes de ativar o encaminhamento, a SERMST ainda precisa definir e aplicar o prazo de retenção dos registros de atribuição no ChatFlow.

## Captura no navegador

- A captura fica desligada por padrão. Quando NEXT_PUBLIC_WHATSAPP_ATTRIBUTION_CAPTURE_ENABLED não está como true no build, o Site não lê nem grava os campos de atribuição, remove o estado anterior do localStorage na próxima visita e não envia o evento de clique. O link do WhatsApp continua funcionando.
- Quando habilitada, a primeira rota é preservada como entry_page junto aos parâmetros permitidos. A URL completa, a query string completa e o fragmento não são armazenados.
- first_touch é definido uma vez por navegador. last_touch só é atualizado quando uma nova rota contém pelo menos um parâmetro permitido; os campos ausentes dessa visita ficam vazios.
- O estado fica no localStorage sem prazo automático de expiração, até a pessoa apagar os dados do site no navegador. Se o armazenamento estiver indisponível, os dados ficam apenas em memória durante a página atual.
- Cada clique gera um UUID v4 (click_id), a rota do clique (click_page) e o identificador estável do botão (button_id), que corresponde ao posicionamento do CTA.
- A rota aceita somente estes button_id: header_text, floating_button, mobile_menu, contact_main, contact_card_exams, contact_card_sst, contact_card_esocial, subscription_received, subscription_contract_sent, clinic_partnership, norma_advisory, training_quote, rh_article_cta, rh_esocial_cta, lead_form_fallback, lead_form, penalty_calculator, cnae_not_found, service_hero, service_local_cta, service_scope_cta, service_final_cta, partner_hero, partner_midpage, partner_contact_card e partner_final. Novos CTAs exigem atualização explícita dessa lista.
- O botão guide_whatsapp_share continua compartilhando o guia via WhatsApp, mas não envia evento à rota e não representa conversa com a SERMST.
- utm_source, utm_medium, utm_campaign, utm_content, utm_term e origem são limitados a 100 caracteres; valores com formato de e-mail ou telefone são descartados. Nenhum campo livre de contato é coletado.

## Evento enviado pelo Site

Quando o receptor estiver configurado, o Site encaminhará um `POST` JSON com este formato:

```json
{
  "schema_version": 1,
  "event": "whatsapp_click",
  "click_id": "uuid-v4",
  "occurred_at": "2026-01-01T12:00:00.000Z",
  "button_id": "floating_button",
  "entry_page": "/servicos/exame-admissional",
  "click_page": "/contato",
  "attribution": {
    "first_touch": {
      "utm_source": "google",
      "utm_medium": "cpc",
      "utm_campaign": "exames-sp",
      "utm_content": "cta-a",
      "utm_term": "exame-admissional",
      "origem": "busca"
    },
    "last_touch": {
      "utm_source": "linkedin",
      "utm_medium": "social",
      "utm_campaign": "sst-empresas",
      "utm_content": "",
      "utm_term": "",
      "origem": ""
    }
  }
}
```

`occurred_at` é gerado pelo servidor do Site. O corpo não contém a saudação do WhatsApp.

## Autenticação servidor a servidor

O ChatFlow deverá fornecer um endpoint receptor HTTPS e um segredo aleatório exclusivo para esta integração. O Site assina o corpo final encaminhado com HMAC-SHA256:

```text
timestamp = Unix time em segundos
signed_message = timestamp + "." + corpo JSON UTF-8 exato
signature = lowercase_hex(HMAC_SHA256(CHATFLOW_ATTRIBUTION_HMAC_SECRET, signed_message))
```

Cabeçalhos enviados:

```text
Content-Type: application/json
X-Site-Timestamp: <timestamp>
X-Site-Signature: v1=<signature>
Idempotency-Key: <click_id>
```

O receptor deve recalcular a assinatura sobre os bytes exatos recebidos, comparar em tempo constante, rejeitar timestamps fora de uma janela curta (por exemplo, cinco minutos) e deduplicar `click_id` usando `Idempotency-Key`. Uma resposta HTTP 2xx significa que o evento foi aceito. O ChatFlow deve documentar o caminho do endpoint, a janela de timestamp e o formato de resposta antes de habilitarmos o encaminhamento.

## Configuração

A flag NEXT_PUBLIC_WHATSAPP_ATTRIBUTION_CAPTURE_ENABLED é pública e incorporada ao JavaScript no build; seu valor não é um segredo e não muda apenas com a troca de variáveis em runtime. Mantenha-a false até o gateway e o encaminhamento ao ChatFlow estarem prontos. A flag WHATSAPP_CLICK_GATEWAY_RATE_LIMIT_CONFIGURED é server-side e só pode ser true após a validação do Nginx/WAF.

Definir apenas no ambiente do servidor do Site, depois que o ChatFlow entregar o receptor e o segredo:

```text
CHATFLOW_ATTRIBUTION_ENDPOINT=<URL HTTPS fornecida pelo ChatFlow>
CHATFLOW_ATTRIBUTION_HMAC_SECRET=<segredo aleatório com pelo menos 32 bytes>
```

O segredo não deve ser colocado em `NEXT_PUBLIC_*`, no código do navegador, em links ou no armazenamento do navegador. Se a URL ou o segredo estiverem ausentes ou incompletos, a rota responde sem encaminhar o evento.

O marcador opcional da saudação fica desligado por padrão. Só depois de o receptor reconhecer esse formato, definir no ambiente de build do Site:

```text
NEXT_PUBLIC_WHATSAPP_CORRELATION_MARKER_ENABLED=true
```

O marcador é anexado ao texto predefinido após a saudação como caracteres invisíveis: U+2063, seguido por 32 seletores de variação U+FE00 a U+FE0F que codificam os 32 dígitos hexadecimais do UUID sem hífens, e outro U+2063. O ChatFlow deverá extrair e remover essa sequência antes de exibir ou encaminhar a mensagem. O valor `click_id` também chega no evento server-to-server; os UTMs nunca são adicionados à URL do WhatsApp.

## Limites operacionais

A rota rejeita payloads acima de 8 KiB, campos extras, botões fora da lista e caminhos fora do formato permitido. A validação de `Origin` continua como camada complementar; ela não é considerada proteção contra automação. O contador em memória de 300 chamadas por processo foi removido. Como o repositório contém apenas um exemplo de proxy Nginx e não a configuração ativa do gateway de produção, a rota fica fechada até a regra compartilhada ser aplicada fora do repositório.

### Regra Nginx para aplicar no proxy do VPS

O guia de deploy deste projeto documenta Nginx encaminhando para `127.0.0.1:3000`. No bloco `http {}` do Nginx ativo, aplicar:

```nginx
map $request_method $whatsapp_click_rate_key {
    default "";
    POST    $binary_remote_addr;
}

limit_req_zone $whatsapp_click_rate_key zone=whatsapp_click:10m rate=60r/m;
```

No `server {}` HTTPS que atende `sermst.com.br` e `www.sermst.com.br`, adicionar o local exato antes do proxy genérico:

```nginx
location = /api/whatsapp/click {
    client_max_body_size 8k;
    limit_req zone=whatsapp_click burst=20 nodelay;
    limit_req_status 429;
    limit_except POST { deny all; }

    proxy_pass http://127.0.0.1:3000;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header Connection "";
}
```

Isso limita apenas `POST /api/whatsapp/click` a 60 requisições por minuto por IP, permite rajada imediata de até 20 e rejeita o excesso com 429. O `limit_req_zone` usa memória compartilhada entre workers do mesmo Nginx. O `client_max_body_size` aplica 8 KiB no proxy. A regra deve ficar no Nginx/gateway público; a porta 3000 precisa aceitar tráfego apenas do proxy, sem caminho público que permita contorná-lo.

Se houver CDN/proxy antes do Nginx, configure o IP real somente a partir das faixas confiáveis desse proxy antes de usar o endereço como chave de limite. Não confie em `X-Forwarded-For` enviado diretamente por qualquer cliente. Sem isso, o Nginx pode limitar todos os usuários pela mesma origem do CDN ou aceitar uma identificação incorreta.

Passos manuais: instalar a regra no proxy ativo; validar com nginx -t; recarregar o Nginx; confirmar que excesso de chamadas retorna 429 e que o Site Node não é acessível diretamente. Só então definir WHATSAPP_CLICK_GATEWAY_RATE_LIMIT_CONFIGURED=true no ambiente server-side do Site. Depois que o receptor HTTPS e o segredo HMAC do ChatFlow estiverem configurados e a retenção dos registros for definida, compilar o Site com NEXT_PUBLIC_WHATSAPP_ATTRIBUTION_CAPTURE_ENABLED=true. Sem essas etapas, mantenha a captura do navegador desligada. A configuração compartilhada é por Nginx host; múltiplos gateways separados exigem limite distribuído entre eles.

A rota não armazena eventos localmente; antes de o ChatFlow estar configurado, os cliques não são persistidos para análise.

Se o encaminhamento ao ChatFlow falhar, o evento poderá se perder, mas o link do WhatsApp continuará abrindo normalmente.
