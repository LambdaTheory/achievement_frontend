import { useEffect, useState } from "react";
import {
  Modal,
  Form,
  Input,
  Select,
  InputNumber,
  Button,
  Row,
  Col,
  Space,
  Tooltip,
  Upload,
  Image,
} from "antd";
import { QuestionCircleOutlined, UploadOutlined } from "@ant-design/icons";
import {
  achievementService,
  type Achievement,
  type RarityOption,
  type UpdateAchievementRequest,
  type CategoryOption,
} from "../../../services/achievements";
import { uploadService } from "../../../services/upload";
import { ApiError, errorHandler } from "../../../utils/api";
import { showError, showSuccess } from "../../../utils/notification";

interface AchievementEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  achievement: Achievement;
  onUpdated: (updated: Achievement) => void;
}

// 分类选项将从API动态获取

export default function AchievementEditModal({
  isOpen,
  onClose,
  achievement,
  onUpdated,
}: AchievementEditModalProps) {
  const [form] = Form.useForm();
  const [rarities, setRarities] = useState<RarityOption[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [iconFile, setIconFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      loadRarities();
      loadCategories();
    }
  }, [isOpen, achievement, form]);

  // 当分类列表加载完成后，初始化表单值
  useEffect(() => {
    if (isOpen && categories.length > 0) {
      // 初始化表单为当前成就值
      form.setFieldsValue({
        name: achievement.name,
        iconUrl: achievement.iconUrl ?? "",
        description: achievement.description ?? "",
        rarity: achievement.rarity ?? "",
        validityDays: achievement.validityDays ?? 0,
        category: achievement.category ?? categories[0]?.code ?? "",
        condition: achievement.condition ?? "",
        grantType: achievement.grantType,
      });
    }
  }, [isOpen, achievement, form, categories]);

  const loadRarities = async () => {
    try {
      const list = await achievementService.listRarities();
      setRarities(list);
    } catch (err) {
      console.error("Load rarities error:", err);
    }
  };

  const loadCategories = async () => {
    try {
      const data = await achievementService.listCategories();
      setCategories(data);
    } catch (err) {
      console.error("Failed to load categories:", err);
      showError("加载分类选项失败");
    }
  };

  const handleSubmit = async (values: any) => {
    try {
      setSubmitting(true);
      console.log('handleSubmit called with iconFile:', iconFile);

      // 处理图标上传
      let iconUrlToUse: string | undefined = undefined;
      if (iconFile) {
        console.log('Starting image upload for file:', iconFile.name);
        try {
          setUploading(true);
          const uploadResult = await uploadService.uploadImage(iconFile);
          iconUrlToUse = uploadResult.url;
          showSuccess("图片上传成功");
        } catch (uploadErr) {
          if (uploadErr instanceof ApiError) {
            showError(`图片上传失败: ${uploadErr.message}`);
          } else {
            showError(`图片上传失败: ${(uploadErr as Error).message}`);
          }
          setSubmitting(false);
          return;
        } finally {
          setUploading(false);
        }
      } else if (values.iconUrl && String(values.iconUrl).trim()) {
        iconUrlToUse = String(values.iconUrl).trim();
      }

      const payload: UpdateAchievementRequest = {
        name: values.name ? String(values.name).trim() : undefined,
        iconUrl: iconUrlToUse,
        description:
          values.description !== undefined
            ? String(values.description).trim()
            : undefined,
        rarity: values.rarity ? String(values.rarity) : undefined,
        validityDays: values.validityDays,
        category: values.category ? String(values.category) : undefined,
        condition:
          values.condition !== undefined
            ? String(values.condition).trim()
            : undefined,
        grantType: values.grantType ? String(values.grantType) : undefined,
      } as UpdateAchievementRequest;

      const updated = await achievementService.update(achievement.id, payload);
      onUpdated(updated);
      onClose();
    } catch (err) {
      if (err instanceof ApiError)
        showError(errorHandler.getUserFriendlyMessage(err));
      else showError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title="编辑成就"
      open={isOpen}
      onCancel={onClose}
      footer={null}
      width={800}
      destroyOnClose
      styles={{
        body: { padding: "24px" },
      }}
    >
      <Form form={form} layout="vertical" onFinish={handleSubmit} size="large">
        <Row gutter={16}>
          <Col span={24}>
            <Form.Item
              label="成就名称"
              name="name"
              rules={[
                { required: true, message: "请输入成就名称" },
                { max: 100, message: "成就名称长度不能超过100个字符" },
              ]}
            >
              <Input placeholder="请输入成就名称" />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item label="稀有度" name="rarity">
              <Select
                placeholder="选择稀有度（留空不修改）"
                allowClear
                options={rarities.map((opt) => ({
                  label: `${opt.name}（${opt.exp} 经验）`,
                  value: opt.code,
                }))}
              />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              label={
                <span>
                  有效期（天）
                  <Tooltip title="0天代表永久有效期">
                    <QuestionCircleOutlined
                      style={{ marginLeft: 4, color: "#999" }}
                    />
                  </Tooltip>
                </span>
              }
              name="validityDays"
              rules={[
                { type: "number", min: 0, message: "有效期必须为非负整数" },
              ]}
            >
              <InputNumber
                placeholder="0 表示永久"
                style={{ width: "100%" }}
                min={0}
              />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item label="分类" name="category">
              <Select
                placeholder="选择分类（留空不修改）"
                allowClear
                options={categories.map((opt) => ({
                  value: opt.code,
                  label: opt.name,
                }))}
              />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item label="发放形式" name="grantType">
              <Input value="手动" disabled />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={24}>
            <Form.Item
              label="发放条件"
              name="condition"
              rules={[{ max: 200, message: "发放条件长度不能超过个字符" }]}
            >
              <Input placeholder="例如：连续完成3次挑战" />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={24}>
            <Form.Item
              label="成就描述"
              name="description"
              rules={[
                { required: true, message: "请输入成就描述" },
                { max: 100, message: "成就描述长度不能超过100个字符" },
              ]}
            >
              <Input placeholder="请输入成就描述" />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={24}>
            <Form.Item
              label="图标 URL"
              name="iconUrl"
              rules={[{ type: "url", message: "请输入有效的URL地址" }]}
            >
              <Input placeholder="https://example.com/icon.png" />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={24}>
            <Form.Item label="图标文件（可选）">
              {achievement.iconUrl && (
                <div style={{ marginBottom: 16 }}>
                  <div style={{ marginBottom: 8, fontSize: 14, fontWeight: 500 }}>
                    当前图标:
                  </div>
                  <Image
                    src={achievement.iconUrl}
                    alt="当前图标"
                    width={64}
                    height={64}
                    style={{ objectFit: 'cover', borderRadius: 4 }}
                  />
                </div>
              )}
              <Upload
                listType="picture-card"
                beforeUpload={() => false}
                onChange={(info) => {
                  console.log('Upload onChange:', info);
                  if (info.file && info.file instanceof File) {
                    console.log('Setting icon file:', info.file);
                    setIconFile(info.file);
                  } else if (info.file.originFileObj) {
                    console.log('Setting icon file from originFileObj:', info.file.originFileObj);
                    setIconFile(info.file.originFileObj);
                  } else {
                    console.log('No valid file found:', info.file);
                  }
                }}
                maxCount={1}
                accept="image/*"
                disabled={uploading || submitting}
              >
                {iconFile ? null : (
                  <div>
                    <UploadOutlined />
                    <div style={{ marginTop: 8 }}>
                      {uploading ? "上传中..." : "选择新图片"}
                    </div>
                  </div>
                )}
              </Upload>
              <div style={{ marginTop: 8, fontSize: 12, color: "#666" }}>
                支持 JPG、PNG、GIF 等格式，文件大小不超过 5MB
              </div>
              {iconFile && (
                <div style={{ marginTop: 4, fontSize: 12, color: "#52c41a" }}>
                  已选择文件: {iconFile.name}
                </div>
              )}
            </Form.Item>
          </Col>
        </Row>

        <Form.Item style={{ marginBottom: 0, marginTop: 32 }}>
          <Space style={{ width: "100%", justifyContent: "flex-end" }}>
            <Button onClick={onClose} size="large">
              取消
            </Button>
            <Button
              type="primary"
              htmlType="submit"
              loading={submitting}
              size="large"
            >
              保存修改
            </Button>
          </Space>
        </Form.Item>
      </Form>
    </Modal>
  );
}
