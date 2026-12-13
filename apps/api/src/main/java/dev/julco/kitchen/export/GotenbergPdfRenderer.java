package dev.julco.kitchen.export;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.net.http.HttpClient;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/**
 * Gotenberg (headless Chromium in its own container) renders the HTML to PDF: route
 * /forms/chromium/convert/html, the document sent as a file named index.html. Gotenberg runs
 * without internet access and without JavaScript (compose.yaml, NetworkPolicy in the cluster): the
 * HTML may only use files sent with it. They are the {@link #ASSETS}, read once from
 * {@code classpath:pdf/} and sent next to index.html, which the template refers to by name.
 */
@Component
class GotenbergPdfRenderer implements PdfRenderer {

    private static final Logger log = LoggerFactory.getLogger(GotenbergPdfRenderer.class);

    /** Mochi's font (Figtree, SIL Open Font License, see pdf/FIGTREE-OFL.txt), logo and mascot. */
    static final List<String> ASSETS =
            List.of("figtree-latin.woff2", "figtree-latin-ext.woff2", "logo-mochi.svg", "mochi-wave.avif", "mochi-cook.avif");

    private final RestClient client;
    private final List<NamedBytes> assets;

    GotenbergPdfRenderer(@Value("${kitchen.gotenberg.url}") String gotenbergUrl) {
        JdkClientHttpRequestFactory requestFactory = new JdkClientHttpRequestFactory(
                HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build());
        requestFactory.setReadTimeout(Duration.ofSeconds(30));
        // A plain builder: Spring Boot 4 only provides a RestClient.Builder bean with its restclient
        // module, not worth a dependency for one internal call.
        this.client = RestClient.builder().baseUrl(gotenbergUrl).requestFactory(requestFactory).build();
        this.assets = ASSETS.stream().map(GotenbergPdfRenderer::readAsset).toList();
    }

    private static NamedBytes readAsset(String name) {
        try {
            return new NamedBytes(name, new ClassPathResource("pdf/" + name).getContentAsByteArray());
        } catch (IOException e) {
            throw new UncheckedIOException("Missing PDF asset " + name, e);
        }
    }

    /** A file of the request: Gotenberg names it after the part's filename. */
    private record NamedBytes(String name, byte[] content) {
        ByteArrayResource resource() {
            return new ByteArrayResource(content) {
                @Override
                public String getFilename() {
                    return name;
                }
            };
        }
    }

    @Override
    public byte[] htmlToPdf(String html) {
        MultiValueMap<String, Object> form = new LinkedMultiValueMap<>();
        form.add("files", new NamedBytes("index.html", html.getBytes(StandardCharsets.UTF_8)).resource());
        assets.forEach(asset -> form.add("files", asset.resource()));
        // Page size and margins come from the template's @page rule.
        form.add("preferCssPageSize", "true");
        form.add("printBackground", "true");
        try {
            byte[] pdf = client.post()
                    .uri("/forms/chromium/convert/html")
                    .contentType(MediaType.MULTIPART_FORM_DATA)
                    .body(form)
                    .retrieve()
                    .body(byte[].class);
            if (pdf == null || pdf.length == 0) {
                throw new PdfRenderingException();
            }
            return pdf;
        } catch (RestClientException e) {
            log.error("Gotenberg failed with {}", e.getClass().getName());
            throw new PdfRenderingException();
        }
    }
}
