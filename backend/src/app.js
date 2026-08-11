import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import customerRouter from "./routes/customer.routes.js";
import ownerRouter from "./routes/owner.routes.js";
import barberRouter from "./routes/barber.routes.js";
import { ApiError } from "./utils/ApiError.js";

const app = express();

const allowedOrigins = process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(",").map((origin) => origin.trim())
    : true;

app.use(cors({
    origin: allowedOrigins,
    credentials: true
}));


// limiting the request so that server can hold the load 
app.use(express.json({ limit: "16kb" }));
// encode url data and put it in object form  
app.use(express.urlencoded({ extended: true, limit: "16kb" }));
// store static files in public
app.use(express.static("public"));

app.use(cookieParser());

app.use("/api/v1/customers", customerRouter);
app.use("/api/v1/owners", ownerRouter);
app.use("/api/v1/barbers", barberRouter);
app.use("/", (req, res) => {
    console.log("health check");
    res.json({ health: "ok", status: 200 });
})
app.use((err, req, res, next) => {
    const statusCode = err instanceof ApiError ? err.statusCode : 500;
    const message = err?.message || "Internal Server Error";

    return res.status(statusCode).json({
        success: false,
        message,
        errors: err?.errors || [],
        data: null,
    });
});

export { app };
