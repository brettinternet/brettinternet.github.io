{{- $base := strings.TrimRight "/" .Site.BaseURL -}}
# {{ .Title }}
{{- with (.Params.description | plainify | chomp) }}

> {{ . }}
{{- end }}
{{- if .Params.redirect_url }}

Redirect: {{ .Params.redirect_url | absURL }}
{{- else }}

- URL: {{ .Permalink }}
{{- if not .PublishDate.IsZero }}
- Published: {{ .PublishDate.Format "2006-01-02" }}
{{- end }}
{{- if and (not .Lastmod.IsZero) (ne (.Lastmod.Format "2006-01-02") (.PublishDate.Format "2006-01-02")) }}
- Updated: {{ .Lastmod.Format "2006-01-02" }}
{{- end }}
{{- with .Params.llm_note }}
- Note: {{ . }}
{{- end }}
{{- $body := "" -}}
{{- if and .File (eq .File.Ext "html") -}}
  {{- $h := .Content -}}
  {{- $h = replaceRE `(?s)<p[^>]*aria-hidden="true"[^>]*>.*?</p>` "" $h -}}
  {{- $h = replaceRE `(?s)<span[^>]*class="[^"]*\bhidden\b[^"]*"[^>]*>.*?</span>` "" $h -}}
  {{- $h = replaceRE `(?s)<picture[^>]*>.*?</picture>` "" $h -}}
  {{- $h = replaceRE `(?s)<figure[^>]*>.*?</figure>` "" $h -}}
  {{- $h = replaceRE `<img[^>]*>` "" $h -}}
  {{- $h = replaceRE `(?s)<h2[^>]*>(.*?)</h2>` "\n\n## $1\n\n" $h -}}
  {{- $h = replaceRE `(?s)<h3[^>]*>(.*?)</h3>` "\n\n### $1\n\n" $h -}}
  {{- /* Convert anchors, preferring data-href when href is "#" */ -}}
  {{- range (findRE `(?s)<a\b[^>]*>.*?</a>` $h) -}}
    {{- $tag := . -}}
    {{- $href := "" -}}
    {{- with findRESubmatch `href="([^"]*)"` $tag 1 }}{{ $href = index (index . 0) 1 }}{{ end -}}
    {{- if or (eq $href "") (eq $href "#") -}}
      {{- with findRESubmatch `data-href="([^"]*)"` $tag 1 }}{{ $href = index (index . 0) 1 }}{{ end -}}
    {{- end -}}
    {{- $label := replaceRE `(?s)^<a\b[^>]*>(.*?)</a>$` "$1" $tag | replaceRE `<[^>]+>` "" | htmlUnescape | replaceRE `\s+` " " | strings.TrimSpace -}}
    {{- if and $href $label -}}
      {{- $h = replace $h $tag (printf "[%s](%s)" $label ($href | absURL)) -}}
    {{- else -}}
      {{- $h = replace $h $tag $label -}}
    {{- end -}}
  {{- end -}}
  {{- $h = replaceRE `(?s)<time[^>]*>(.*?)</time>` "($1)" $h -}}
  {{- range (findRE `(?s)<li[^>]*>.*?</li>` $h) -}}
    {{- $li := . -}}
    {{- $text := replaceRE `(?s)^<li[^>]*>(.*?)</li>$` "$1" $li | replaceRE `<[^>]+>` "" | htmlUnescape | replaceRE `\s+` " " | strings.TrimSpace -}}
    {{- $h = replace $h $li (printf "\n- %s" $text) -}}
  {{- end -}}
  {{- $h = replaceRE `(?s)<p[^>]*>(.*?)</p>` "\n\n$1\n\n" $h -}}
  {{- $h = replaceRE `(?s)<b[^>]*>(.*?)</b>` "**$1**" $h -}}
  {{- $h = replaceRE `(?s)<strong[^>]*>(.*?)</strong>` "**$1**" $h -}}
  {{- $h = replaceRE `(?s)<code[^>]*>(.*?)</code>` "`$1`" $h -}}
  {{- $h = replaceRE `<[^>]+>` "" $h -}}
  {{- $h = htmlUnescape $h -}}
  {{- $h = replaceRE `[ \t]+\n` "\n" $h -}}
  {{- $h = replaceRE `\n[ \t]+` "\n" $h -}}
  {{- $h = replaceRE `\n{3,}` "\n\n" $h -}}
  {{- $body = strings.TrimSpace $h -}}
{{- else -}}
  {{- $md := .RawContent -}}
  {{- /* Strip commented-out shortcodes and duplicate X URL comments */ -}}
  {{- $md = replaceRE `(?s)<!--\s*\{\{<.*?>\}\}\s*-->` "" $md -}}
  {{- $md = replaceRE `<!--\s*https://x\.com/[^>]*-->` "" $md -}}
  {{- /* Expand card shortcodes */ -}}
  {{- range (findRE `(?s)\{\{<\s*card\b.*?>\}\}` $md) -}}
    {{- $sc := . -}}
    {{- $title := "" -}}
    {{- $desc := "" -}}
    {{- $href := "" -}}
    {{- with findRESubmatch `title="([^"]*)"` $sc 1 }}{{ $title = index (index . 0) 1 }}{{ end -}}
    {{- with findRESubmatch `description="([^"]*)"` $sc 1 }}{{ $desc = index (index . 0) 1 }}{{ end -}}
    {{- with findRESubmatch `href="([^"]*)"` $sc 1 }}{{ $href = index (index . 0) 1 }}{{ end -}}
    {{- $out := printf "[%s](%s)" ($title | default $href) ($href | absURL) -}}
    {{- if $desc }}{{ $out = printf "%s — %s" $out $desc }}{{ end -}}
    {{- $md = replace $md $sc $out -}}
  {{- end -}}
  {{- /* Expand cta shortcodes */ -}}
  {{- range (findRE `(?s)\{\{<\s*cta\b.*?>\}\}` $md) -}}
    {{- $sc := . -}}
    {{- $msg := "" -}}
    {{- $href := "" -}}
    {{- with findRESubmatch `message="([^"]*)"` $sc 1 }}{{ $msg = index (index . 0) 1 }}{{ end -}}
    {{- with findRESubmatch `href="([^"]*)"` $sc 1 }}{{ $href = index (index . 0) 1 }}{{ end -}}
    {{- if or (eq $href "") (eq $href "#") -}}
      {{- with findRESubmatch `data-href="([^"]*)"` $sc 1 }}{{ $href = index (index . 0) 1 }}{{ end -}}
    {{- end -}}
    {{- $out := printf "[%s](%s)" ($msg | default $href) ($href | absURL) -}}
    {{- $md = replace $md $sc $out -}}
  {{- end -}}
  {{- /* Expand x (Twitter) shortcodes */ -}}
  {{- range (findRE `(?s)\{\{<\s*x\b.*?>\}\}` $md) -}}
    {{- $sc := . -}}
    {{- $user := "" -}}
    {{- $id := "" -}}
    {{- with findRESubmatch `user="([^"]*)"` $sc 1 }}{{ $user = index (index . 0) 1 }}{{ end -}}
    {{- with findRESubmatch `id="([^"]*)"` $sc 1 }}{{ $id = index (index . 0) 1 }}{{ end -}}
    {{- $out := printf "[Post by @%s on X](https://x.com/%s/status/%s)" $user $user $id -}}
    {{- $md = replace $md $sc $out -}}
  {{- end -}}
  {{- /* Expand image shortcodes */ -}}
  {{- range (findRE `(?s)\{\{<\s*image\b.*?>\}\}` $md) -}}
    {{- $sc := . -}}
    {{- $src := "" -}}
    {{- $alt := "" -}}
    {{- $caption := "" -}}
    {{- with findRESubmatch `src="([^"]*)"` $sc 1 }}{{ $src = index (index . 0) 1 }}{{ end -}}
    {{- with findRESubmatch `alt="([^"]*)"` $sc 1 }}{{ $alt = index (index . 0) 1 }}{{ end -}}
    {{- with findRESubmatch `caption="([^"]*)"` $sc 1 }}{{ $caption = index (index . 0) 1 }}{{ end -}}
    {{- $imgURL := $src -}}
    {{- if and $src (not (hasPrefix $src "http")) (not (hasPrefix $src "/")) -}}
      {{- $imgURL = printf "%s%s" $.Permalink (strings.TrimPrefix "./" $src) -}}
    {{- else if hasPrefix $src "/" -}}
      {{- $imgURL = $src | absURL -}}
    {{- end -}}
    {{- $out := printf "![%s](%s)" $alt $imgURL -}}
    {{- if $caption }}{{ $out = printf "%s\n*%s*" $out $caption }}{{ end -}}
    {{- $md = replace $md $sc $out -}}
  {{- end -}}
  {{- /* Expand video shortcodes */ -}}
  {{- range (findRE `(?s)\{\{<\s*video\b.*?>\}\}` $md) -}}
    {{- $sc := . -}}
    {{- $src := "" -}}
    {{- with findRESubmatch `src="([^"]*)"` $sc 1 }}{{ $src = index (index . 0) 1 }}{{ end -}}
    {{- $vidURL := $src -}}
    {{- if and $src (not (hasPrefix $src "http")) (not (hasPrefix $src "/")) -}}
      {{- $vidURL = printf "%s%s" $.Permalink (strings.TrimPrefix "./" $src) -}}
    {{- else if hasPrefix $src "/" -}}
      {{- $vidURL = $src | absURL -}}
    {{- end -}}
    {{- $md = replace $md $sc (printf "[Video](%s)" $vidURL) -}}
  {{- end -}}
  {{- /* Expand note shortcodes */ -}}
  {{- range (findRE `(?s)\{\{<\s*note\b.*?>\}\}.*?\{\{<\s*/note\s*>\}\}` $md) -}}
    {{- $sc := . -}}
    {{- $title := "Note" -}}
    {{- with findRESubmatch `title="([^"]*)"` $sc 1 }}{{ $title = index (index . 0) 1 }}{{ end -}}
    {{- $inner := replaceRE `(?s)^\{\{<\s*note\b.*?>\}\}(.*?)\{\{<\s*/note\s*>\}\}$` "$1" $sc | replaceRE `\s+` " " | strings.TrimSpace -}}
    {{- $md = replace $md $sc (printf "> **%s:** %s" $title $inner) -}}
  {{- end -}}
  {{- /* Clean raw HTML shortcode blocks */ -}}
  {{- range (findRE `(?s)\{\{<\s*raw\s*>\}\}.*?\{\{<\s*/raw\s*>\}\}` $md) -}}
    {{- $sc := . -}}
    {{- $inner := replaceRE `(?s)^\{\{<\s*raw\s*>\}\}(.*?)\{\{<\s*/raw\s*>\}\}$` "$1" $sc -}}
    {{- /* Drop redundant decorative app icon header + duplicate H1 */ -}}
    {{- $inner = replaceRE `(?s)<div class="flex justify-center">\s*<img[^>]*>\s*</div>\s*<h1[^>]*>.*?</h1>` "" $inner -}}
    {{- /* Drop image-only anchor wrappers (e.g. app icon links on downloads) */ -}}
    {{- $inner = replaceRE `(?s)<a\b[^>]*>\s*<img[^>]*>\s*</a>` "" $inner -}}
    {{- /* Convert remaining standalone img tags to Markdown images */ -}}
    {{- range (findRE `<img\b[^>]*>` $inner) -}}
      {{- $img := . -}}
      {{- $src := "" -}}
      {{- $alt := "" -}}
      {{- with findRESubmatch `src="([^"]*)"` $img 1 }}{{ $src = index (index . 0) 1 }}{{ end -}}
      {{- with findRESubmatch `alt="([^"]*)"` $img 1 }}{{ $alt = index (index . 0) 1 }}{{ end -}}
      {{- $imgURL := $src -}}
      {{- if and $src (not (hasPrefix $src "http")) (not (hasPrefix $src "/")) -}}
        {{- $imgURL = printf "%s%s" $.Permalink (strings.TrimPrefix "./" $src) -}}
      {{- else if hasPrefix $src "/" -}}
        {{- $imgURL = $src | absURL -}}
      {{- end -}}
      {{- $inner = replace $inner $img (printf "![%s](%s)" $alt $imgURL) -}}
    {{- end -}}
    {{- /* Convert anchors inside raw blocks */ -}}
    {{- range (findRE `(?s)<a\b[^>]*>.*?</a>` $inner) -}}
      {{- $tag := . -}}
      {{- $href := "" -}}
      {{- with findRESubmatch `href="([^"]*)"` $tag 1 }}{{ $href = index (index . 0) 1 }}{{ end -}}
      {{- $label := replaceRE `(?s)^<a\b[^>]*>(.*?)</a>$` "$1" $tag | replaceRE `<[^>]+>` "" | htmlUnescape | replaceRE `\s+` " " | strings.TrimSpace -}}
      {{- if and $href $label -}}
        {{- $inner = replace $inner $tag (printf "[%s](%s)" $label ($href | absURL)) -}}
      {{- else -}}
        {{- $inner = replace $inner $tag $label -}}
      {{- end -}}
    {{- end -}}
    {{- $inner = replaceRE `(?s)<kbd[^>]*>(.*?)</kbd>` "`$1`" $inner -}}
    {{- $inner = replaceRE `(?s)<code[^>]*>(.*?)</code>` "`$1`" $inner -}}
    {{- range (findRE `(?s)<li[^>]*>.*?</li>` $inner) -}}
      {{- $li := . -}}
      {{- $clean := replaceRE `(?s)^<li[^>]*>(.*?)</li>$` "$1" $li | replaceRE `<[^>]+>` "" | htmlUnescape -}}
      {{- $parts := slice -}}
      {{- range (split $clean "\n") -}}
        {{- $p := strings.TrimSpace . -}}
        {{- if and $p (ne $p "|") -}}
          {{- $parts = $parts | append $p -}}
        {{- end -}}
      {{- end -}}
      {{- $inner = replace $inner $li (printf "\n- %s" (delimit $parts " | ")) -}}
    {{- end -}}
    {{- $inner = replaceRE `<[^>]+>` "" $inner -}}
    {{- $inner = htmlUnescape $inner -}}
    {{- $lines := slice -}}
    {{- range (split $inner "\n") -}}
      {{- $line := strings.TrimSpace . -}}
      {{- if $line -}}
        {{- $lines = $lines | append $line -}}
      {{- end -}}
    {{- end -}}
    {{- $md = replace $md $sc (delimit $lines "\n") -}}
  {{- end -}}
  {{- /* Clean inline <kbd> tags outside raw blocks */ -}}
  {{- $md = replaceRE `(?s)<kbd[^>]*>(.*?)</kbd>` "`$1`" $md -}}
  {{- /* Resolve root-relative markdown links ](/path) to absolute URLs */ -}}
  {{- $md = replace $md "](/" (printf "](%s/" $base) -}}
  {{- /* Drop a redundant leading H1 that repeats the page title */ -}}
  {{- $md = strings.TrimSpace $md -}}
  {{- $h1 := printf "# %s" .Title -}}
  {{- if hasPrefix $md $h1 -}}
    {{- $md = strings.TrimPrefix $h1 $md | strings.TrimSpace -}}
  {{- end -}}
  {{- $md = replaceRE `\n{3,}` "\n\n" $md -}}
  {{- $body = strings.TrimSpace $md -}}
{{- end }}

{{ $body }}
{{- end }}
