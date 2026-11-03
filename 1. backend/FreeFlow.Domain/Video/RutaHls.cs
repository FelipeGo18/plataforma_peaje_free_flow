using System.Text.RegularExpressions;

namespace FreeFlow.Domain.Video
{
    /// <summary>
    /// Nombres que el backend acepta antes de armar una URL hacia MediaMTX (proxy HLS de /api/video).
    /// Solo un stream con nombre simple y un archivo HLS: así no se pueden pedir otras rutas de MediaMTX
    /// (<c>..</c>, <c>?</c>, <c>%</c>, la API <c>/v3/...</c>).
    /// </summary>
    public static class RutaHls
    {
        // Nombres de stream del pórtico: camara1, camara_norte, cam-2…
        private static readonly Regex Stream = new(@"^[A-Za-z0-9_-]{1,64}$", RegexOptions.Compiled);

        // Lo que sirve el muxer HLS de MediaMTX: index.m3u8, main_stream.m3u8, *_init.mp4, *_seg12.mp4, *_part3.mp4…
        private static readonly Regex Archivo = new(@"^[A-Za-z0-9_-][A-Za-z0-9_.-]{0,127}\.(m3u8|mp4|m4s|ts)$", RegexOptions.Compiled);

        public static bool EsStreamValido(string? id) => id != null && Stream.IsMatch(id);

        public static bool EsArchivoValido(string? archivo) =>
            archivo != null && Archivo.IsMatch(archivo) && !archivo.Contains("..");
    }
}
