using FreeFlow.Domain.Video;

namespace FreeFlow.Domain.Tests
{
    public class RutaHlsTests
    {
        [Theory]
        [InlineData("camara1")]
        [InlineData("camara_norte")]
        [InlineData("cam-2")]
        public void Streams_validos(string id) => Assert.True(RutaHls.EsStreamValido(id));

        [Theory]
        [InlineData("")]
        [InlineData(null)]
        [InlineData("..")]
        [InlineData("camara1/../v3")]
        [InlineData("camara1?x=1")]
        [InlineData("camara%2F1")]
        [InlineData("cámara1")]
        public void Streams_invalidos(string? id) => Assert.False(RutaHls.EsStreamValido(id));

        [Fact]
        public void Stream_de_mas_de_64_caracteres_no_vale() =>
            Assert.False(RutaHls.EsStreamValido(new string('a', 65)));

        [Theory]
        [InlineData("index.m3u8")]
        [InlineData("main_stream.m3u8")]
        [InlineData("7a3b_main_init.mp4")]
        [InlineData("7a3b_main_seg12.mp4")]
        [InlineData("7a3b_main_part3.mp4")]
        [InlineData("seg1.m4s")]
        [InlineData("seg1.ts")]
        public void Archivos_hls_validos(string archivo) => Assert.True(RutaHls.EsArchivoValido(archivo));

        [Theory]
        [InlineData("")]
        [InlineData(null)]
        [InlineData("..m3u8")]
        [InlineData("a..m3u8")]
        [InlineData(".index.m3u8")]
        [InlineData("index.m3u8?_HLS_msn=1")]
        [InlineData("config.yml")]
        [InlineData("index")]
        [InlineData("..%2F..%2Fv3%2Fconfig.m3u8")]
        public void Archivos_invalidos(string? archivo) => Assert.False(RutaHls.EsArchivoValido(archivo));
    }
}
