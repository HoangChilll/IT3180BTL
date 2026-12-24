# Build: tải dependency trước để Docker cache lớp này, chỉ build lại khi pom.xml đổi.
FROM eclipse-temurin:21-jdk AS build
WORKDIR /src
COPY .mvn/ .mvn/
COPY mvnw pom.xml ./
RUN chmod +x mvnw && ./mvnw -q -B dependency:go-offline
COPY src/ src/
# Test cần MySQL thật nên chạy riêng bằng `./mvnw test`, không chạy khi build image.
RUN ./mvnw -q -B -DskipTests package && cp target/backend-*.jar /app.jar

FROM eclipse-temurin:21-jre
RUN groupadd --system app && useradd --system --gid app --no-create-home app
WORKDIR /app
COPY --from=build /app.jar app.jar
USER app
EXPOSE 8080
ENV JAVA_OPTS="-XX:MaxRAMPercentage=75"
ENTRYPOINT ["sh", "-c", "exec /opt/java/openjdk/bin/java $JAVA_OPTS -jar /app/app.jar"]
