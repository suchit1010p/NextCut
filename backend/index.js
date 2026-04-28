import dotenv from "dotenv";

dotenv.config();

const { default: connectDB } = await import("./src/db/db.js");
const { app } = await import("./src/app.js");

connectDB()
    .then(() => {
        app.listen(process.env.PORT || 8000, "0.0.0.0", () => {
            console.log(`server is running on ${process.env.PORT || 8000}`);
        });
    })
    .catch((error) => {
        console.log("MongoDB connection fail !!!", error);
    });

