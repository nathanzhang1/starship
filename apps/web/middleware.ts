export { default } from "next-auth/middleware";

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/applications/:path*",
    "/processes/:path*",
    "/calendar/:path*",
    "/analytics/:path*",
    "/resumes/:path*",
    "/settings/:path*",
  ],
};
