import { PSGCServiceError, searchPSGCLocations } from "@/lib/psgc/client";

const PRIVATE_NO_STORE = {
  "Cache-Control": "private, no-store",
};

function jsonError(message: string, status: number): Response {
  return Response.json(
    { error: message },
    { status, headers: PRIVATE_NO_STORE },
  );
}

export async function GET(request: Request): Promise<Response> {
  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";

  if (
    query.length < 2 ||
    query.length > 80 ||
    /[^\p{L}\p{M}\p{N}\s.'’()/-]/u.test(query)
  ) {
    return jsonError("Enter a Philippine place name between 2 and 80 characters.", 400);
  }

  try {
    const locations = await searchPSGCLocations(query);
    return Response.json(
      { locations },
      { headers: PRIVATE_NO_STORE },
    );
  } catch (error) {
    const serviceError = error instanceof PSGCServiceError ? error : null;
    const status = serviceError?.status === 404 ? 404
      : serviceError?.status === 429 ? 429
      : serviceError?.status === 504 ? 504
      : 502;
    return jsonError(
      serviceError?.message ?? "Philippine location search is temporarily unavailable.",
      status,
    );
  }
}
