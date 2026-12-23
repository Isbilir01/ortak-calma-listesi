export const notFound = (req, res) => {
    res.status(404).json({
        message: "Endpoint bulunamadı."
    });
};

export const errorHandler = (error, req, res, next) => {
    if (res.headersSent) {
        return next(error);
    }

    if (error.type === "entity.parse.failed") {
        return res.status(400).json({
            message: "Geçersiz JSON formatı."
        });
    }

    if (error.type === "entity.too.large") {
        return res.status(413).json({
            message: "İstek boyutu çok büyük."
        });
    }

    console.error("Sunucu hatası:", error.message);

    return res.status(500).json({
        message: "Beklenmeyen sunucu hatası."
    });
};