# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
- **Membros do ministério de louvor** da Primeira Igreja Batista em São Carlos (PIBSC), cerca de 30 pessoas. São músicos e vocais de várias idades, incluindo **membros mais velhos**. Usam o celular para ver em qual culto estão escalados, confirmar presença, marcar disponibilidade, trocar com colegas e abrir a cifra, a letra e o áudio no tom do dia.
- **Líder do louvor** (um por ministério, o autor). Monta cultos, escalas e repertório, e aprova quem entra.
- **Onde usam:** em casa durante a semana, para ensaiar e se organizar, no celular ou **no computador**, e no palco durante o culto, às vezes com pouca luz. Os modos claro e escuro recebem o mesmo cuidado, e o app precisa funcionar bem do celular ao PC.

## Product Purpose
Tirar do líder o trabalho manual de montar escalas e manter um arquivo por tom no Google Drive. Cada música é cadastrada uma vez, o tom é escolhido na escala, e o app entrega a cifra, a letra e o áudio já naquele tom. Dá certo quando ninguém precisa cobrar disponibilidade e quando o membro chega à música do dia em poucos toques.

## Positioning
Feito pelo próprio líder, para este ministério: segue o jeito como ele já trabalha (cifras em .docx, dois cultos por domingo, trocas entre colegas da mesma função) e tem custo mensal zero para a igreja.

## Operating Context
- Cultos aos domingos às 9h e às 18h30, além de especiais com título, como cantatas.
- Os membros já usam o Moises para isolar instrumentos.
- Hoje a comunicação acontece pelo WhatsApp.

## Capabilities and Constraints
- PWA em React + TypeScript e API em Python/FastAPI.
- Papéis: líder e membro. A entrada é por convite, com aprovação do líder.
- Fora do MVP: outros ministérios, chat, modo offline completo.

## Brand Commitments
- **Nome:** Hallel.
- **Paleta:** derivada da identidade da PIBSC (verde profundo, verde-esmeralda, vermelho da cruz, creme, com dourado e vinho do jubileu de 70 anos).
- **Logo:** próprio do Hallel. O logo da igreja não é usado no app por enquanto.
- **Sensação:** moderno e vibrante.
- **Referências de nível:** Asaph (app de ministério), Spotify e Moises.

## Evidence on Hand
- Não há fotos, depoimentos nem dados reais de uso. Nomes e músicas nas telas de exemplo são ilustrativos.

## Product Principles
1. Simplicidade para os membros mais velhos vem antes de tudo: letra grande, poucos toques e nada para configurar.
2. O que importa no domingo (onde estou escalado, qual música, em qual tom) aparece primeiro.
3. O membro resolve sozinho o que hoje depende de cobrança do líder.
4. Custo mensal zero para a igreja.

## Accessibility & Inclusion
- Texto base de 18px, alvos de toque de pelo menos 48px e contraste AA nos modos claro e escuro.
- Respeitar a preferência por movimento reduzido.
