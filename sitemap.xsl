<?xml version="1.0" encoding="UTF-8"?>
<xsl:stylesheet version="1.0"
                xmlns:xsl="http://www.w3.org/1999/XSL/Transform"
                xmlns:sm="http://www.sitemaps.org/schemas/sitemap/0.9"
                xmlns:xhtml="http://www.w3.org/1999/xhtml"
                exclude-result-prefixes="sm xhtml">
  <xsl:output method="html" encoding="UTF-8" indent="yes"/>

  <xsl:template match="/">
    <html lang="en">
      <head>
        <meta charset="utf-8"/>
        <meta name="viewport" content="width=device-width, initial-scale=1"/>
        <title>XML Sitemap - konjabess.com</title>
        <style>
          * { box-sizing: border-box; }
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
            background: #f4f6f8;
            color: #1f2937;
            margin: 0;
            padding: 24px 16px;
          }
          .container {
            max-width: 1120px;
            margin: 0 auto;
            background: #fff;
            border-radius: 10px;
            box-shadow: 0 2px 10px rgba(0, 0, 0, 0.06);
            overflow: hidden;
          }
          .header {
            background: #0f172a;
            color: #f8fafc;
            padding: 24px 28px;
          }
          .header h1 { margin: 0 0 6px; font-size: 22px; }
          .header p { margin: 0; color: #cbd5e1; font-size: 14px; }
          .stats {
            padding: 14px 28px;
            background: #f8fafc;
            border-bottom: 1px solid #e2e8f0;
            font-size: 14px;
            color: #475569;
          }
          .stats strong { color: #0f172a; }
          .table-wrap { overflow-x: auto; padding: 12px; }
          table { width: 100%; border-collapse: collapse; font-size: 13.5px; }
          th {
            text-align: left;
            padding: 12px 14px;
            background: #f1f5f9;
            color: #334155;
            border-bottom: 2px solid #e2e8f0;
          }
          td { padding: 10px 14px; border-bottom: 1px solid #e2e8f0; }
          tr:hover td { background: #f8fafc; }
          a { color: #0284c7; text-decoration: none; word-break: break-all; }
          a:hover { text-decoration: underline; }
          .badge {
            display: inline-block;
            padding: 2px 8px;
            border-radius: 999px;
            background: #e0f2fe;
            color: #0369a1;
            font-size: 12px;
          }
          .footer {
            padding: 14px 28px;
            font-size: 12.5px;
            color: #64748b;
            background: #f8fafc;
            border-top: 1px solid #e2e8f0;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>XML Sitemap</h1>
            <p>Generated for <strong>konjabess.com</strong> — Search Engine &amp; Crawler Index</p>
          </div>

          <xsl:variable name="urls" select="/*[local-name()='urlset']/*[local-name()='url']"/>

          <div class="stats">
            Total URLs: <strong><xsl:value-of select="count($urls)"/></strong>
            &#160;|&#160; Type: <strong>Multi-language URL Set (hreflang)</strong>
          </div>

          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>URL</th>
                  <th>Alternates (hreflang)</th>
                  <th>Last Modified</th>
                </tr>
              </thead>
              <tbody>
                <xsl:for-each select="$urls">
                  <xsl:variable name="loc" select="normalize-space(*[local-name()='loc'])"/>
                  <xsl:variable name="lastmod" select="normalize-space(*[local-name()='lastmod'])"/>
                  <xsl:variable name="altCount" select="count(*[local-name()='link'][@rel='alternate'])"/>
                  <tr>
                    <td><xsl:value-of select="position()"/></td>
                    <td>
                      <a href="{$loc}"><xsl:value-of select="$loc"/></a>
                    </td>
                    <td>
                      <span class="badge"><xsl:value-of select="$altCount"/> languages</span>
                    </td>
                    <td>
                      <xsl:choose>
                        <xsl:when test="$lastmod != ''"><xsl:value-of select="$lastmod"/></xsl:when>
                        <xsl:otherwise>-</xsl:otherwise>
                      </xsl:choose>
                    </td>
                  </tr>
                </xsl:for-each>
              </tbody>
            </table>
          </div>

          <div class="footer">
            Styled with <code>/sitemap.xsl</code> for browsers. Search engines read the raw XML directly.
          </div>
        </div>
      </body>
    </html>
  </xsl:template>
</xsl:stylesheet>