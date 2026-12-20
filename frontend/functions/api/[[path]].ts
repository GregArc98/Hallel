// Repassa /api/* para a API no Cloud Run. Assim o site e a API ficam na mesma origem,
// e o cookie de sessão funciona sem CORS. API_ORIGEM é configurada no projeto do Pages.
export const onRequest: PagesFunction<{ API_ORIGEM: string }> = async ({ request, env }) => {
  const url = new URL(request.url);
  return fetch(new Request(new URL(url.pathname + url.search, env.API_ORIGEM), request));
};
