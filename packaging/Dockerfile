FROM python:3.12-slim
LABEL org.opencontainers.image.source="https://github.com/Vivekp088/it-automation-toolkit"
WORKDIR /lab
COPY enterprise.py verify_backup.py restore_demo.py spooler_demo.py test_walkthroughs.py ./
COPY fixtures/enterprise-before.json fixtures/enterprise-after.json fixtures/enterprise-missing.json ./fixtures/
USER 65532:65532
ENV PYTHONDONTWRITEBYTECODE=1
ENTRYPOINT ["python"]
CMD ["-m", "unittest", "-v", "test_walkthroughs"]
