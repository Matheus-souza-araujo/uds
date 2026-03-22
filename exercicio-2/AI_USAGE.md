# AI Usage — Exercício 2

Já havia identificado os principais problemas do código (findAll no controller trazendo todas as faturas e filtro em memória por userId), userId indefinido causando vazamento de dados, lógica no controller, risco de vazamento intermitente, repository injetado diretamente, e também já tinha trazido algumas abordagens para o follow-up sobre picos de 500 requisições simultâneas.

A IA auxiliou a **complementar** o trabalho:

- **Problemas:** Ampliou a lista com os demais problemas identificáveis (ausência de guard, req sem tipagem).

- **Código corrigido:** Ajudou a validar correção implementanda procurando se havia mais algum furo

- **Follow-up:** Ajudou a elaborar exemplos e a deixar esteticamente mais bonito o arquivo .md
